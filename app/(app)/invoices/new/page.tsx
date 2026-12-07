import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { PageHeader } from "@/components/page-header";
import { Receipt } from "lucide-react";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import type { EditableLineItem } from "@/components/line-items-editor";
import type { CurrencyCode } from "@/lib/currency";
import type { DiscountType } from "@/lib/validations/line-item";

export default async function NewInvoicePage({
  searchParams,
}: PageProps<"/invoices/new">) {
  const params = await searchParams;
  const purchaseOrderId =
    typeof params.purchaseOrderId === "string" ? params.purchaseOrderId : undefined;
  const quoteIdParam =
    typeof params.quoteId === "string" ? params.quoteId : undefined;

  const customers = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  let defaultCustomerId: string | undefined;
  let defaultQuoteId: string | undefined = quoteIdParam;
  let defaultLineItems: EditableLineItem[] | undefined;
  let defaultCurrency: CurrencyCode | undefined;
  let defaultDiscountType: DiscountType | undefined;
  let defaultDiscountValue: string | undefined;
  let sourceLabel: string | undefined;

  if (purchaseOrderId) {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { customer: true, quote: { include: { lineItems: true } } },
    });
    if (po) {
      defaultCustomerId = po.customerId;
      defaultQuoteId = po.quoteId;
      defaultCurrency = po.currency;
      defaultDiscountType = po.quote.discountType;
      defaultDiscountValue = po.quote.discountValue.toString();
      defaultLineItems = po.quote.lineItems.map((li) => ({
        description: li.description,
        quantity: li.quantity.toString(),
        unit: li.unit,
        unitPrice: li.unitPrice.toString(),
        taxRate: li.taxRate.toString(),
      }));
      sourceLabel = `${po.poNumber} (Quote ${po.quote.quoteNumber})`;
    }
  } else if (quoteIdParam) {
    defaultQuoteId = undefined;
    const quote = await prisma.quote.findUnique({
      where: { id: quoteIdParam, ...CURRENT_QUOTE },
      include: { customer: true, lineItems: true },
    });
    if (quote) {
      defaultQuoteId = quote.id;
      defaultCustomerId = quote.customerId;
      defaultCurrency = quote.currency;
      defaultDiscountType = quote.discountType;
      defaultDiscountValue = quote.discountValue.toString();
      defaultLineItems = quote.lineItems.map((li) => ({
        description: li.description,
        quantity: li.quantity.toString(),
        unit: li.unit,
        unitPrice: li.unitPrice.toString(),
        taxRate: li.taxRate.toString(),
      }));
      sourceLabel = `Quote ${quote.quoteNumber}`;
    }
  }

  return (
    <div>
      <PageHeader
        icon={Receipt}
        tone="green"
        title="New invoice"
        description="Bill a customer and track payment."
      />
                <InvoiceForm
            customers={customers}
            defaultCustomerId={defaultCustomerId}
            defaultQuoteId={defaultQuoteId}
            defaultPurchaseOrderId={purchaseOrderId}
            defaultLineItems={defaultLineItems}
            defaultCurrency={defaultCurrency}
            defaultDiscountType={defaultDiscountType}
            defaultDiscountValue={defaultDiscountValue}
            sourceLabel={sourceLabel}
          />
    </div>
  );
}
