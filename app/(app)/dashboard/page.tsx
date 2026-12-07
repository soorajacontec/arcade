import Link from "next/link";
import { CheckCircle2, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel } from "@/components/ui-kit";
import { formatCurrency, formatDate } from "@/lib/format";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/lib/currency";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;
const ATTENTION_LIMIT = 6;

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const params = await searchParams;
  // Money is never summed across currencies, so the whole page shows one at a time.
  const currency =
    CURRENCIES.find((c) => c.code === params.currency)?.code ?? DEFAULT_CURRENCY;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const soon = new Date(today.getTime() + 7 * DAY);
  const months = Array.from(
    { length: 6 },
    (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1),
  );

  const [sentQuotes, draftQuotes, openOrders, unpaid, payments, recentQuotes, recentInvoices, settings, session] =
    await Promise.all([
      prisma.quote.findMany({
        where: { ...CURRENT_QUOTE, currency, status: "SENT" },
        include: { customer: { select: { name: true } } },
        orderBy: { expiryDate: "asc" },
      }),
      prisma.quote.findMany({
        where: { ...CURRENT_QUOTE, currency, status: "DRAFT" },
        include: { customer: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
        take: ATTENTION_LIMIT,
      }),
      prisma.purchaseOrder.findMany({
        where: { currency, status: { not: "CANCELLED" }, invoices: { none: {} } },
        include: { customer: { select: { name: true } } },
        orderBy: { receivedDate: "asc" },
      }),
      prisma.invoice.findMany({
        where: { currency, status: { in: ["SENT", "OVERDUE"] } },
        include: { customer: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
      }),
      prisma.payment.findMany({
        where: { invoice: { currency }, paidDate: { gte: months[0] } },
        select: { amount: true, paidDate: true },
      }),
      prisma.quote.findMany({
        where: { ...CURRENT_QUOTE, currency },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { customer: { select: { name: true } } },
      }),
      prisma.invoice.findMany({
        where: { currency },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { customer: { select: { name: true } } },
      }),
      prisma.companySettings.findFirst({ select: { companyName: true } }),
      auth(),
    ]);

  const sum = (rows: { total: unknown }[]) => rows.reduce((n, r) => n + Number(r.total), 0);
  const outstanding = unpaid.reduce((n, i) => n + Number(i.total) - Number(i.amountPaid), 0);
  const overdue = unpaid.filter(
    (i) => i.status === "OVERDUE" || (i.dueDate !== null && i.dueDate < today),
  );

  const collections = months.map((start) => ({
    label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(start),
    total: payments
      .filter(
        (p) =>
          p.paidDate.getFullYear() === start.getFullYear() &&
          p.paidDate.getMonth() === start.getMonth(),
      )
      .reduce((n, p) => n + Number(p.amount), 0),
  }));
  const collectedThisMonth = collections[collections.length - 1].total;
  const peak = Math.max(...collections.map((c) => c.total));

  const stages = [
    {
      label: "1 · Quotes awaiting reply",
      value: sum(sentQuotes),
      hint: plural(sentQuotes.length, "quote"),
      href: "/quotes?status=SENT",
      accent: "border-t-chart-4",
    },
    {
      label: "2 · Orders to invoice",
      value: sum(openOrders),
      hint: plural(openOrders.length, "purchase order"),
      href: "/purchase-orders",
      accent: "border-t-chart-2",
    },
    {
      label: "3 · Invoiced, unpaid",
      value: outstanding,
      hint: `${plural(unpaid.length, "invoice")} · ${overdue.length} overdue`,
      href: "/invoices",
      accent: "border-t-primary",
    },
    {
      label: "4 · Collected",
      value: collectedThisMonth,
      hint: "this month",
      href: "/invoices",
      accent: "border-t-chart-3",
    },
  ];

  const attention = [
    ...overdue.map((i) => ({
      key: i.id,
      title: `${i.invoiceNumber} is overdue`,
      detail: `${i.customer.name} · ${formatCurrency(Number(i.total) - Number(i.amountPaid), currency)}`,
      href: `/invoices/${i.id}`,
      action: "Record payment",
    })),
    ...sentQuotes
      .filter((q) => q.expiryDate && q.expiryDate <= soon)
      .map((q) => ({
        key: q.id,
        title: `${q.quoteNumber} ${q.expiryDate! < today ? "has lapsed" : `expires ${formatDate(q.expiryDate!)}`}`,
        detail: `${q.customer.name} · ${formatCurrency(q.total, currency)}`,
        href: `/quotes/${q.id}`,
        action: "Follow up",
      })),
    ...openOrders.map((po) => ({
      key: po.id,
      title: `${po.poNumber} is not invoiced yet`,
      detail: `${po.customer.name} · ${formatCurrency(po.total, currency)}`,
      href: `/invoices/new?purchaseOrderId=${po.id}`,
      action: "Create invoice",
    })),
    ...draftQuotes.map((q) => ({
      key: q.id,
      title: `${q.quoteNumber} is still a draft`,
      detail: `${q.customer.name} · ${formatCurrency(q.total, currency)}`,
      href: `/quotes/${q.id}`,
      action: "Open",
    })),
  ];

  const activity = [
    ...recentQuotes.map((q) => ({ ...q, number: q.quoteNumber, href: `/quotes/${q.id}` })),
    ...recentInvoices.map((i) => ({ ...i, number: i.invoiceNumber, href: `/invoices/${i.id}` })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Home"
        description={`Amounts in ${currency}`}
        action={
          <div className="flex flex-wrap gap-1 rounded-lg border bg-card p-1">
            {CURRENCIES.map((c) => (
              <Link
                key={c.code}
                href={`/dashboard?currency=${c.code}`}
                aria-current={c.code === currency ? "page" : undefined}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium",
                  c.code === currency
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {c.code}
              </Link>
            ))}
          </div>
        }
      />

      {!settings?.companyName && session?.user.role === "ADMIN" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-card p-4 text-sm">
          <p>
            <span className="font-semibold">Finish setup.</span>{" "}
            <span className="text-muted-foreground">
              Printed documents have no letterhead until company details are added in Settings.
            </span>
          </p>
          <Button variant="outline" render={<Link href="/settings/templates" />} nativeButton={false}>
            Add company details
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stages.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={cn(
              "rounded-xl border border-t-[3px] bg-card p-4 transition-colors hover:bg-muted/50",
              s.accent,
            )}
          >
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="my-1.5 text-lg font-bold tabular-nums sm:text-2xl">
              {formatCurrency(s.value, currency)}
            </p>
            <p className="text-xs text-muted-foreground">{s.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Needs your attention" bodyClassName="py-1">
          {attention.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Nothing waiting on you" />
          ) : (
            <ul className="divide-y">
              {attention.slice(0, ATTENTION_LIMIT).map((a) => (
                <li key={a.key} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{a.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={a.href} />}
                    nativeButton={false}
                  >
                    {a.action}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Collections, last 6 months" description="The latest month is to date">
          {peak === 0 ? (
            <p className="text-sm text-muted-foreground">No payments recorded in {currency}.</p>
          ) : (
            <div className="flex h-52 gap-2">
              {collections.map((c) => (
                <div
                  key={c.label}
                  className="flex flex-1 flex-col items-center gap-1.5"
                  title={`${c.label}: ${formatCurrency(c.total, currency)}`}
                >
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-8 max-w-full rounded-t bg-primary"
                      style={{ height: `${(c.total / peak) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{c.label}</span>
                  <span className="sr-only">{formatCurrency(c.total, currency)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Recent activity" bodyClassName="p-0">
        {activity.length === 0 ? (
          <EmptyState icon={FileText} title={`No ${currency} documents yet`} />
        ) : (
          <ul className="divide-y">
            {activity.map((d) => (
              <li key={d.id}>
                <Link
                  href={d.href}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-5 py-3 text-sm hover:bg-muted/50 sm:grid-cols-[1fr_1.5fr_auto_10rem]"
                >
                  <span className="font-semibold">{d.number}</span>
                  <span className="hidden truncate sm:block">{d.customer.name}</span>
                  <StatusBadge status={d.status} />
                  <span className="hidden text-right tabular-nums sm:block">
                    {formatCurrency(d.total, currency)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
