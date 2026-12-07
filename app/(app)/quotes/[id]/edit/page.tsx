import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDocumentSettings } from "@/lib/settings";
import { PageHeader } from "@/components/page-header";
import { QuoteForm } from "@/components/quotes/quote-form";
import type { CurrencyCode } from "@/lib/currency";

const toDateInput = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function EditQuotePage({ params }: PageProps<"/quotes/[id]/edit">) {
  const { id } = await params;

  const [quote, customers, settings] = await Promise.all([
    prisma.quote.findUnique({
      where: { id },
      include: {
        lineItems: { orderBy: { sortOrder: "asc" } },
        revisedBy: { select: { id: true } },
        _count: { select: { purchaseOrders: true, invoices: true } },
      },
    }),
    prisma.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, contactName: true, address: true } }),
    getDocumentSettings("QUOTE"),
  ]);

  if (!quote) notFound();
  if (quote.status !== "DRAFT" || quote.revisedBy || quote._count.purchaseOrders + quote._count.invoices > 0) {
    redirect(`/quotes/${id}`);
  }

  return (
    <div>
      <PageHeader title={`Edit ${quote.quoteNumber}`} description="Only draft quotes can be edited." />
      <QuoteForm
        settings={settings}
        customers={customers}
        quoteId={quote.id}
        initial={{
          quoteNumber: quote.quoteNumber,
          customerId: quote.customerId,
          currency: quote.currency as CurrencyCode,
          issueDate: toDateInput(quote.issueDate),
          expiryDate: toDateInput(quote.expiryDate),
          notes: quote.notes ?? "",
          remarks: quote.remarks ?? "",
          discountType: quote.discountType,
          discountValue: String(Number(quote.discountValue)),
          items: quote.lineItems.map((li) => ({
            description: li.description,
            quantity: String(Number(li.quantity)),
            unit: li.unit,
            unitPrice: String(Number(li.unitPrice)),
            taxRate: String(Number(li.taxRate)),
          })),
        }}
      />
    </div>
  );
}
