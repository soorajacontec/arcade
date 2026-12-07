"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { runAction, UserError } from "@/lib/action-result";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { invoiceSchema, paymentSchema, type InvoiceInput, type PaymentInput } from "@/lib/validations/invoice";
import { calculateLineTotal, calculateTotals } from "@/lib/validations/line-item";
import { nextDocumentNumber } from "@/lib/document-numbers";

export async function createInvoice(input: InvoiceInput) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const parsed = invoiceSchema.parse(input);
    const totals = calculateTotals(parsed.lineItems, parsed);

    // An invoice raised from a PO keeps that PO's quote; only a direct one must be current.
    if (parsed.quoteId && !parsed.purchaseOrderId) {
      const superseded = await prisma.quote.count({
        where: { id: parsed.quoteId, revisedBy: { isNot: null } },
      });
      if (superseded) throw new UserError("That quote has been superseded by a newer revision.");
    }

    const invoice = await prisma.$transaction(async (tx) => {
      const invoiceNumber = await nextDocumentNumber(tx, "INVOICE");
      return tx.invoice.create({
        data: {
          invoiceNumber,
          customerId: parsed.customerId,
          currency: parsed.currency,
          quoteId: parsed.quoteId || null,
          purchaseOrderId: parsed.purchaseOrderId || null,
          issueDate: parsed.issueDate,
          dueDate: parsed.dueDate,
          notes: parsed.notes,
          createdById: session.user.id,
          subtotal: totals.subtotal,
          taxTotal: totals.taxTotal,
          discountType: parsed.discountType,
          discountValue: parsed.discountValue,
          discountAmount: totals.discountAmount,
          total: totals.total,
          lineItems: {
            create: parsed.lineItems.map((item, index) => ({
              description: item.description,
              quantity: item.quantity,
              unit: item.unit,
              unitPrice: item.unitPrice,
              taxRate: item.taxRate,
              lineTotal: calculateLineTotal(item),
              sortOrder: index,
            })),
          },
        },
      });
    });

    await logActivity("Invoice created", invoice.invoiceNumber);
    revalidatePath("/", "layout");
    redirect(`/invoices/${invoice.id}`);
  });
}

export async function updateInvoiceStatus(
  id: string,
  status: "DRAFT" | "SENT" | "PAID" | "OVERDUE" | "VOID",
) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const invoice = await prisma.invoice.update({ where: { id }, data: { status } });
    await logActivity("Invoice status changed", `${invoice.invoiceNumber}: ${status}`);

    revalidatePath("/", "layout");
    revalidatePath(`/invoices/${id}`);
  });
}

export async function recordPayment(invoiceId: string, input: PaymentInput) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const parsed = paymentSchema.parse(input);

    await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          invoiceId,
          amount: parsed.amount,
          paidDate: parsed.paidDate,
          method: parsed.method,
          reference: parsed.reference,
        },
      });

      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id: invoiceId },
        include: { payments: true },
      });

      const totalPaid = invoice.payments.reduce(
        (sum, p) => sum + Number(p.amount),
        0,
      );

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          amountPaid: totalPaid,
          status: totalPaid >= Number(invoice.total) ? "PAID" : invoice.status,
        },
      });
    });

    const paid = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    await logActivity("Payment recorded", `${paid?.invoiceNumber}: ${paid?.currency} ${parsed.amount}`);
    revalidatePath(`/invoices/${invoiceId}`);
  });
}

export async function deleteInvoice(id: string) {
  return runAction(async () => {
    const session = await auth();
    if (session?.user.role !== "ADMIN") throw new UserError("Not authorized");

    const invoice = await prisma.invoice.delete({ where: { id } });
    await logActivity("Invoice deleted", invoice.invoiceNumber);

    revalidatePath("/", "layout");
    redirect("/invoices");
  });
}
