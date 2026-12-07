"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { runAction, UserError } from "@/lib/action-result";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { Prisma } from "@/lib/generated/prisma/client";
import { quoteSchema, type QuoteInput } from "@/lib/validations/quote";
import { calculateLineTotal, calculateTotals } from "@/lib/validations/line-item";
import { nextDocumentNumber } from "@/lib/document-numbers";
import { REVISABLE_STATUSES, revisionNumber } from "@/lib/quote-revisions";

type QuoteStatus = "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";

/** Allowed manual status changes. ACCEPTED is final once a PO may exist against it. */
const ALLOWED_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  DRAFT: ["SENT"],
  SENT: ["ACCEPTED", "REJECTED", "EXPIRED", "DRAFT"],
  ACCEPTED: [],
  REJECTED: ["DRAFT"],
  EXPIRED: ["DRAFT"],
};

function buildQuoteData(parsed: QuoteInput) {
  const totals = calculateTotals(parsed.lineItems, parsed);
  return {
    quoteNumber: parsed.quoteNumber,
    customerId: parsed.customerId,
    currency: parsed.currency,
    issueDate: parsed.issueDate,
    expiryDate: parsed.expiryDate ?? null,
    notes: parsed.notes ?? null,
    remarks: parsed.remarks ?? null,
    subtotal: totals.subtotal,
    taxTotal: totals.taxTotal,
    discountType: parsed.discountType,
    discountValue: parsed.discountValue,
    discountAmount: totals.discountAmount,
    total: totals.total,
  };
}

function buildLineItems(parsed: QuoteInput) {
  return parsed.lineItems.map((item, index) => ({
    description: item.description,
    quantity: item.quantity,
    unit: item.unit,
    unitPrice: item.unitPrice,
    taxRate: item.taxRate,
    lineTotal: calculateLineTotal(item),
    sortOrder: index,
  }));
}

/** Everything a copied or revised quote takes from its source. */
function copyOfQuote(source: Prisma.QuoteGetPayload<{ include: { lineItems: true } }>) {
  return {
    customerId: source.customerId,
    currency: source.currency,
    notes: source.notes,
    remarks: source.remarks,
    subtotal: source.subtotal,
    taxTotal: source.taxTotal,
    discountType: source.discountType,
    discountValue: source.discountValue,
    discountAmount: source.discountAmount,
    total: source.total,
    lineItems: {
      create: source.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        lineTotal: item.lineTotal,
        sortOrder: item.sortOrder,
      })),
    },
  };
}

function rethrowDuplicateNumber(error: unknown, quoteNumber: string): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new UserError(
      `Quotation number "${quoteNumber}" is already in use. Please choose another.`,
    );
  }
  throw error;
}

function revalidateQuotes(id?: string) {
  revalidatePath("/quotes");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/quotes/${id}`);
}

export async function createQuote(input: QuoteInput) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const parsed = quoteSchema.parse(input);

    let quote;
    try {
      quote = await prisma.$transaction(async (tx) => {
        // Advances the internal sequence regardless of the number actually used,
        // so future previews keep suggesting a fresh one.
        await nextDocumentNumber(tx, "QUOTE");
        return tx.quote.create({
          data: {
            ...buildQuoteData(parsed),
            createdById: session.user.id,
            lineItems: { create: buildLineItems(parsed) },
          },
        });
      });
    } catch (error) {
      rethrowDuplicateNumber(error, parsed.quoteNumber);
    }

    await logActivity("Quote created", quote.quoteNumber);
    revalidateQuotes();
    redirect(`/quotes/${quote.id}`);
  });
}

/** Only quotes still in DRAFT with nothing recorded against them can be edited. */
export async function updateQuote(id: string, input: QuoteInput) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const parsed = quoteSchema.parse(input);

    const existing = await prisma.quote.findUniqueOrThrow({
      where: { id },
      include: { revisedBy: { select: { id: true } }, _count: { select: { purchaseOrders: true, invoices: true } } },
    });
    if (existing.revisedBy) {
      throw new UserError("This quote has been superseded by a newer revision.");
    }
    if (existing.status !== "DRAFT") {
      throw new UserError("Only draft quotes can be edited. Reopen the quote as a draft first.");
    }
    if (existing._count.purchaseOrders > 0 || existing._count.invoices > 0) {
      throw new UserError("This quote has documents recorded against it and can't be edited.");
    }

    try {
      await prisma.$transaction([
        prisma.quoteLineItem.deleteMany({ where: { quoteId: id } }),
        prisma.quote.update({
          where: { id },
          data: {
            ...buildQuoteData(parsed),
            lineItems: { create: buildLineItems(parsed) },
          },
        }),
      ]);
    } catch (error) {
      rethrowDuplicateNumber(error, parsed.quoteNumber);
    }

    await logActivity("Quote edited", parsed.quoteNumber);
    revalidateQuotes(id);
    redirect(`/quotes/${id}`);
  });
}

/**
 * Creates the next revision of a quote as a DRAFT and opens it for editing. The
 * source is superseded (derived from the link, so deleting the draft restores it).
 */
export async function reviseQuote(id: string) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const source = await prisma.quote.findUniqueOrThrow({
      where: { id },
      include: {
        lineItems: { orderBy: { sortOrder: "asc" } },
        revisedBy: { select: { id: true } },
        _count: { select: { purchaseOrders: true, invoices: true } },
      },
    });

    if (source.revisedBy) throw new UserError("This quote already has a newer revision.");
    if (!REVISABLE_STATUSES.includes(source.status)) {
      throw new UserError("A draft quote can be edited directly; it doesn't need a revision.");
    }
    if (source._count.purchaseOrders > 0 || source._count.invoices > 0) {
      throw new UserError("This quote has documents recorded against it and can't be revised.");
    }

    // Same validity period as before, counted from today.
    const issueDate = new Date(new Date().toISOString().slice(0, 10));
    const expiryDate = source.expiryDate
      ? new Date(issueDate.getTime() + (source.expiryDate.getTime() - source.issueDate.getTime()))
      : null;
    const quoteNumber = revisionNumber(source.quoteNumber, source.revision);

    let revised;
    try {
      revised = await prisma.quote.create({
        data: {
          ...copyOfQuote(source),
          quoteNumber,
          issueDate,
          expiryDate,
          revision: source.revision + 1,
          revisionOfId: source.id,
          createdById: session.user.id,
        },
      });
    } catch (error) {
      rethrowDuplicateNumber(error, quoteNumber);
    }

    await logActivity("Quote revised", `${source.quoteNumber} → ${quoteNumber}`);
    revalidateQuotes(id);
    redirect(`/quotes/${revised.id}/edit`);
  });
}

/** Copies a quote (any status) into a fresh DRAFT with a new number and today's dates. */
export async function duplicateQuote(id: string) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const source = await prisma.quote.findUniqueOrThrow({
      where: { id },
      include: { lineItems: { orderBy: { sortOrder: "asc" } } },
    });

    const copy = await prisma.$transaction(async (tx) => {
      const quoteNumber = await nextDocumentNumber(tx, "QUOTE");
      return tx.quote.create({
        data: {
          ...copyOfQuote(source),
          quoteNumber,
          createdById: session.user.id,
        },
      });
    });

    await logActivity("Quote duplicated", `${source.quoteNumber} → ${copy.quoteNumber}`);
    revalidateQuotes();
    redirect(`/quotes/${copy.id}`);
  });
}

export async function updateQuoteStatus(id: string, status: QuoteStatus) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const quote = await prisma.quote.findUniqueOrThrow({
      where: { id },
      include: { revisedBy: { select: { id: true } }, _count: { select: { purchaseOrders: true, invoices: true } } },
    });

    if (quote.revisedBy) {
      throw new UserError("This quote has been superseded by a newer revision.");
    }
    if (!ALLOWED_TRANSITIONS[quote.status].includes(status)) {
      throw new UserError(`A ${quote.status.toLowerCase()} quote can't be marked as ${status.toLowerCase()}.`);
    }
    if (status === "DRAFT" && (quote._count.purchaseOrders > 0 || quote._count.invoices > 0)) {
      throw new UserError("This quote has documents recorded against it and can't be reopened.");
    }

    await prisma.quote.update({ where: { id }, data: { status } });

    await logActivity("Quote status changed", `${quote.quoteNumber}: ${quote.status} → ${status}`);
    revalidateQuotes(id);
  });
}

export async function deleteQuote(id: string) {
  return runAction(async () => {
    const session = await auth();
    if (session?.user.role !== "ADMIN") throw new UserError("Not authorized");

    const quote = await prisma.quote.findUniqueOrThrow({
      where: { id },
      include: { revisedBy: { select: { id: true } }, _count: { select: { purchaseOrders: true, invoices: true } } },
    });

    if (quote._count.purchaseOrders > 0 || quote._count.invoices > 0) {
      throw new UserError(
        "This quote has a purchase order or invoice recorded against it and can't be deleted.",
      );
    }

    if (quote.revisedBy) {
      throw new UserError("Delete the newer revision first.");
    }

    await prisma.quote.delete({ where: { id } });

    await logActivity("Quote deleted", quote.quoteNumber);
    revalidateQuotes();
    redirect("/quotes");
  });
}
