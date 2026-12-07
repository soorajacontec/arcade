import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const FIELDS = {
  id: true,
  quoteNumber: true,
  status: true,
  total: true,
  currency: true,
  createdAt: true,
  revisionOfId: true,
  createdBy: { select: { name: true } },
  revisedBy: { select: { id: true } },
} as const;

const findVersion = (id: string) =>
  prisma.quote.findUnique({ where: { id }, select: FIELDS });

/** All versions of a quote, newest first. Renders nothing until a revision exists. */
export async function RevisionHistory({ quoteId }: { quoteId: string }) {
  const current = await findVersion(quoteId);
  if (!current) return null;

  const versions = [current];
  for (let v = current; v.revisedBy; ) {
    const next = await findVersion(v.revisedBy.id);
    if (!next) break;
    versions.unshift((v = next));
  }
  for (let v = current; v.revisionOfId; ) {
    const previous = await findVersion(v.revisionOfId);
    if (!previous) break;
    versions.push((v = previous));
  }
  if (versions.length === 1) return null;

  return (
    <section className="mx-auto w-full max-w-4xl overflow-hidden rounded-xl border bg-card print:hidden">
      <h2 className="border-b px-4 py-3 text-sm font-semibold">Revision history</h2>
      <ul className="divide-y">
        {versions.map((v) => (
          <li key={v.id}>
            <Link
              href={`/quotes/${v.id}`}
              aria-current={v.id === quoteId ? "page" : undefined}
              className={cn(
                "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-muted/50",
                v.id === quoteId && "bg-muted/60",
              )}
            >
              <span>
                <span className="font-semibold">{v.quoteNumber}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatDate(v.createdAt)} · {v.createdBy.name}
                  {v.revisedBy ? " · Superseded" : " · Current"}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <StatusBadge status={v.status} />
                <span className="tabular-nums">{formatCurrency(v.total, v.currency)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
