import Link from "next/link";
import { CalendarClock, CalendarDays, Receipt } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, IconTile } from "@/components/ui-kit";
import { formatCurrency, formatDate } from "@/lib/format";

export async function InvoicesTable() {
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {invoices.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices yet"
          description="Raise an invoice from a purchase order or create one directly."
        />
      ) : (
        <ul className="divide-y">
          {invoices.map((inv) => {
            const total = Number(inv.total);
            const paid = Number(inv.amountPaid);
            const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            return (
              <li key={inv.id}>
                <Link
                  href={`/invoices/${inv.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <IconTile icon={Receipt} tone="green" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{inv.invoiceNumber}</p>
                      <p className="truncate text-xs text-muted-foreground">{inv.customer.name}</p>
                    </div>
                  </div>
                  <div className="hidden flex-col gap-0.5 text-xs text-muted-foreground sm:flex">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" /> {formatDate(inv.issueDate)}
                    </p>
                    {inv.dueDate && (
                      <p className="flex items-center gap-1.5">
                        <CalendarClock className="size-3.5" /> Due {formatDate(inv.dueDate)}
                      </p>
                    )}
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(inv.total, inv.currency)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">{pct}% paid</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-chart-3" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
                    <StatusBadge status={inv.status} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
