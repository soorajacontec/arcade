import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { PageHeader } from "@/components/page-header";
import { ClipboardList } from "lucide-react";
import { Panel } from "@/components/ui-kit";
import { PurchaseOrderForm } from "@/components/purchase-orders/purchase-order-form";

export default async function NewPurchaseOrderPage({
  searchParams,
}: PageProps<"/purchase-orders/new">) {
  const params = await searchParams;
  const defaultQuoteId =
    typeof params.quoteId === "string" ? params.quoteId : undefined;

  const quotes = await prisma.quote.findMany({
    where: { ...CURRENT_QUOTE, status: "ACCEPTED", purchaseOrders: { none: {} } },
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });

  return (
    <div>
      <PageHeader
        icon={ClipboardList}
        tone="amber"
        title="Record purchase order"
        description="Log the customer's PO received against an accepted quote."
      />
      <Panel className="max-w-2xl">
          <PurchaseOrderForm
            quotes={quotes.map((q) => ({
              id: q.id,
              quoteNumber: q.quoteNumber,
              total: q.total.toString(),
              currency: q.currency,
              customerName: q.customer.name,
            }))}
            defaultQuoteId={defaultQuoteId}
          />
      </Panel>
    </div>
  );
}
