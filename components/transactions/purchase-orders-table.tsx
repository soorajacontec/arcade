import Link from "next/link";
import { CalendarDays, ClipboardList, FileText, Hash } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, IconTile } from "@/components/ui-kit";
import { formatCurrency, formatDate } from "@/lib/format";

export async function PurchaseOrdersTable() {
  const purchaseOrders = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true, quote: true },
  });

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {purchaseOrders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No purchase orders yet"
          description="Record a customer's PO from an accepted quote to see it here."
        />
      ) : (
        <ul className="divide-y">
          {purchaseOrders.map((po) => (
            <li key={po.id}>
              <Link
                href={`/purchase-orders/${po.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_auto]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <IconTile icon={ClipboardList} tone="amber" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{po.poNumber}</p>
                    <p className="truncate text-xs text-muted-foreground">{po.customer.name}</p>
                  </div>
                </div>
                <div className="hidden flex-col gap-0.5 text-xs text-muted-foreground sm:flex">
                  <p className="flex items-center gap-1.5">
                    <Hash className="size-3.5" /> {po.customerPoReference}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <FileText className="size-3.5" /> {po.quote.quoteNumber}
                    <span className="opacity-60">·</span>
                    <CalendarDays className="size-3.5" /> {formatDate(po.receivedDate)}
                  </p>
                </div>
                <p className="font-semibold tabular-nums sm:text-right">
                  {formatCurrency(po.total, po.currency)}
                </p>
                <div className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
                  <StatusBadge status={po.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
