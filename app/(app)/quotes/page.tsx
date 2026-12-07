import Link from "next/link";
import { FileText, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE, REVISABLE_STATUSES } from "@/lib/quote-revisions";
import { Prisma } from "@/lib/generated/prisma/client";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QuoteStatusActions } from "@/components/quotes/quote-status-actions";
import { DuplicateQuoteButton } from "@/components/quotes/duplicate-quote-button";
import { ReviseQuoteButton } from "@/components/quotes/revise-quote-button";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate } from "@/lib/format";
import { QUOTE_STATUSES } from "@/lib/validations/quote";

type Status = (typeof QUOTE_STATUSES)[number];

function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (QUOTE_STATUSES as readonly string[]).includes(v);
}

function href(q: string, status?: Status, selected?: string) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (status) p.set("status", status);
  if (selected) p.set("selected", selected);
  const s = p.toString();
  return s ? `/quotes?${s}` : "/quotes";
}

export default async function QuotesPage({ searchParams }: PageProps<"/quotes">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = isStatus(params.status) ? params.status : undefined;

  const where: Prisma.QuoteWhereInput = {
    ...CURRENT_QUOTE,
    ...(status && { status }),
    ...(q && {
      OR: [
        { quoteNumber: { contains: q, mode: "insensitive" } },
        { customer: { name: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };

  const [quotes, grouped] = await Promise.all([
    prisma.quote.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } } },
    }),
    prisma.quote.groupBy({ by: ["status"], where: CURRENT_QUOTE, _count: true }),
  ]);

  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count])) as Partial<
    Record<Status, number>
  >;
  const total = grouped.reduce((n, g) => n + g._count, 0);
  const decided = (counts.ACCEPTED ?? 0) + (counts.REJECTED ?? 0);
  const winRate = decided ? Math.round(((counts.ACCEPTED ?? 0) / decided) * 100) : null;
  const now = new Date();

  // The side panel (wide screens only) follows ?selected=, falling back to the first row.
  const selectedId = quotes.some((x) => x.id === params.selected)
    ? (params.selected as string)
    : quotes[0]?.id;
  const selected = selectedId
    ? await prisma.quote.findUnique({
        where: { id: selectedId },
        include: { customer: { select: { name: true } }, purchaseOrders: true, invoices: true },
      })
    : null;

  return (
    <div>
      <PageHeader
        title="Quotes"
        description={
          winRate === null
            ? "Create, send and track quotes through to acceptance."
            : `Win rate ${winRate}% of decided quotes`
        }
        action={
          <Button render={<Link href="/quotes/new" />} nativeButton={false}>
            <Plus /> New quote
          </Button>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {[undefined, ...QUOTE_STATUSES].map((s) => {
              const active = s === status;
              const count = s ? (counts[s] ?? 0) : total;
              return (
                <Link
                  key={s ?? "all"}
                  href={href(q, s)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {s ? s.charAt(0) + s.slice(1).toLowerCase() : "All"}
                  <span className={cn("tabular-nums", active ? "opacity-80" : "opacity-60")}>
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>
          <form action="/quotes" className="relative w-full lg:w-72">
            {status && <input type="hidden" name="status" value={status} />}
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              key={q}
              defaultValue={q}
              placeholder="Search number or customer…"
              className="h-9 pl-8"
            />
          </form>
        </div>

        {quotes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <FileText className="size-5 text-muted-foreground" />
            </span>
            <p className="font-medium">{total === 0 ? "No quotes yet" : "No quotes match your filters"}</p>
            <p className="text-sm text-muted-foreground">
              {total === 0
                ? "Create your first quotation to get started."
                : "Try a different search or status."}
            </p>
            {total === 0 && (
              <Button render={<Link href="/quotes/new" />} nativeButton={false}>
                <Plus /> New quote
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">Number</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Customer</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">Issued</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">Valid until</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {quotes.map((quote) => {
                  const lapsed =
                    quote.status === "SENT" && quote.expiryDate && quote.expiryDate < now;
                  return (
                    <tr
                      key={quote.id}
                      className={cn(
                        "relative hover:bg-muted/50",
                        quote.id === selectedId && "xl:bg-muted/60",
                      )}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        {/* Stretched links: preview in the panel on wide screens, open otherwise. */}
                        <Link
                          href={`/quotes/${quote.id}`}
                          className="after:absolute after:inset-0 xl:hidden"
                        >
                          {quote.quoteNumber}
                        </Link>
                        <Link
                          href={href(q, status, quote.id)}
                          scroll={false}
                          className="hidden after:absolute after:inset-0 xl:inline"
                        >
                          {quote.quoteNumber}
                        </Link>
                        <p className="text-xs font-normal text-muted-foreground sm:hidden">
                          {quote.customer.name}
                        </p>
                        <span className="mt-1 block sm:hidden">
                          <StatusBadge status={quote.status} />
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">{quote.customer.name}</td>
                      <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">
                        {formatDate(quote.issueDate)}
                      </td>
                      <td
                        className={cn(
                          "hidden whitespace-nowrap px-4 py-3 md:table-cell",
                          lapsed && "font-medium text-amber-600 dark:text-amber-400",
                        )}
                      >
                        {quote.expiryDate ? formatDate(quote.expiryDate) : "—"}
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <StatusBadge status={quote.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {formatCurrency(quote.total, quote.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

        {selected && (
          <aside className="sticky top-20 hidden flex-col gap-4 rounded-xl border bg-card p-4 xl:flex">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">{selected.quoteNumber}</h2>
                <p className="truncate text-sm text-muted-foreground">{selected.customer.name}</p>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            <p className="text-2xl font-bold tabular-nums">
              {formatCurrency(selected.total, selected.currency)}
            </p>
            <ol className="flex flex-col gap-2 text-sm">
              {progressSteps(selected).map((step) => (
                <li key={step.label} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "size-2.5 rounded-full border",
                      step.done && "border-primary bg-primary",
                    )}
                  />
                  <span className={cn(!step.done && "text-muted-foreground")}>{step.label}</span>
                  <span className="sr-only">{step.done ? "(done)" : "(pending)"}</span>
                </li>
              ))}
            </ol>
            <QuoteStatusActions
              quoteId={selected.id}
              status={selected.status}
              locked={selected.purchaseOrders.length + selected.invoices.length > 0}
            />
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <Button
                size="sm"
                variant="outline"
                render={<Link href={`/quotes/${selected.id}`} />}
                nativeButton={false}
              >
                Open &amp; print
              </Button>
              <DuplicateQuoteButton quoteId={selected.id} />
              {REVISABLE_STATUSES.includes(selected.status) &&
                selected.purchaseOrders.length + selected.invoices.length === 0 && (
                  <ReviseQuoteButton quoteId={selected.id} />
                )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function progressSteps(quote: {
  status: string;
  purchaseOrders: unknown[];
  invoices: { status: string }[];
}) {
  const invoiced = quote.invoices.filter((i) => i.status !== "VOID");
  return [
    { label: "Created", done: true },
    { label: "Sent", done: quote.status !== "DRAFT" },
    { label: "Accepted", done: quote.status === "ACCEPTED" },
    { label: "Purchase order", done: quote.purchaseOrders.length > 0 },
    { label: "Invoice", done: invoiced.length > 0 },
    { label: "Paid", done: invoiced.length > 0 && invoiced.every((i) => i.status === "PAID") },
  ];
}
