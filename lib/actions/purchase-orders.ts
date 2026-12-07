"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { runAction, UserError } from "@/lib/action-result";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import {
  purchaseOrderSchema,
  type PurchaseOrderInput,
} from "@/lib/validations/purchase-order";
import { nextDocumentNumber } from "@/lib/document-numbers";

export async function createPurchaseOrder(input: PurchaseOrderInput) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const parsed = purchaseOrderSchema.parse(input);

    const quote = await prisma.quote.findUniqueOrThrow({
      where: { id: parsed.quoteId },
      include: { revisedBy: { select: { id: true } } },
    });

    if (quote.revisedBy) {
      throw new UserError("This quote has been superseded by a newer revision.");
    }

    if (quote.status !== "ACCEPTED") {
      throw new UserError("Quote must be Accepted before recording a purchase order");
    }

    const po = await prisma.$transaction(async (tx) => {
      const poNumber = await nextDocumentNumber(tx, "PURCHASE_ORDER");
      return tx.purchaseOrder.create({
        data: {
          poNumber,
          customerPoReference: parsed.customerPoReference,
          receivedDate: parsed.receivedDate,
          notes: parsed.notes,
          quoteId: quote.id,
          customerId: quote.customerId,
          currency: quote.currency,
          total: quote.total,
        },
      });
    });

    await logActivity("Purchase order recorded", `${po.poNumber} for quote ${quote.quoteNumber}`);
    revalidatePath("/", "layout");
    revalidatePath(`/quotes/${quote.id}`);
    redirect(`/purchase-orders/${po.id}`);
  });
}

export async function updatePurchaseOrderStatus(
  id: string,
  status: "RECEIVED" | "CONFIRMED" | "CANCELLED",
) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Not authenticated");

    const po = await prisma.purchaseOrder.update({ where: { id }, data: { status } });
    await logActivity("Purchase order status changed", `${po.poNumber}: ${status}`);

    revalidatePath("/", "layout");
    revalidatePath(`/purchase-orders/${id}`);
  });
}

export async function deletePurchaseOrder(id: string) {
  return runAction(async () => {
    const session = await auth();
    if (session?.user.role !== "ADMIN") throw new UserError("Not authorized");

    const po = await prisma.purchaseOrder.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { invoices: true } } },
    });

    if (po._count.invoices > 0) {
      throw new UserError(
        "This purchase order has an invoice recorded against it and can't be deleted.",
      );
    }

    await prisma.purchaseOrder.delete({ where: { id } });

    await logActivity("Purchase order deleted", po.poNumber);
    revalidatePath("/", "layout");
    redirect("/purchase-orders");
  });
}
