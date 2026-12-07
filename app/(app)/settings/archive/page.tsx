import Link from "next/link";
import { Archive, Paperclip, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui-kit";
import { DeleteDocumentDialog } from "@/components/documents/delete-document-dialog";
import { deleteArchiveRecord } from "@/lib/actions/archive";
import { ARCHIVE_TYPES, archiveLabel } from "@/lib/archive";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;

export default async function ArchivePage({ searchParams }: PageProps<"/settings/archive">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const type = ARCHIVE_TYPES.find((t) => t.type === params.type)?.type;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const where: Prisma.ArchiveRecordWhereInput = {
    ...(type && { type }),
    ...(q && {
      OR: [
        { number: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { ocrText: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [records, matching] = await Promise.all([
    prisma.archiveRecord.findMany({
      where,
      orderBy: [{ documentDate: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      omit: { ocrText: true },
    }),
    prisma.archiveRecord.count({ where }),
  ]);

  const link = (next: { type?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (next.type) p.set("type", next.type);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    return `/settings/archive${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Old documents entered for reference. They don&apos;t count towards current totals.
        </p>
        <Button render={<Link href="/settings/archive/new" />} nativeButton={false}>
          <Plus /> Add old record
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[undefined, ...ARCHIVE_TYPES].map((t) => (
              <Link
                key={t?.type ?? "all"}
                href={link({ type: t?.type })}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium",
                  t?.type === type
                    ? "border-primary bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t?.label ?? "All"}
              </Link>
            ))}
          </div>
          <form action="/settings/archive" className="relative w-full xl:w-72">
            {type && <input type="hidden" name="type" value={type} />}
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              key={q}
              name="q"
              defaultValue={q}
              placeholder="Search number, customer or text…"
              className="h-9 pl-8"
            />
          </form>
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={Archive}
            title={q || type ? "No records match" : "The archive is empty"}
            description="Use “Add old record” to enter past documents."
          />
        ) : (
          <ul className="divide-y">
            {records.map((r) => (
              <li
                key={r.id}
                className="grid gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_9rem_16rem] md:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.number}</p>
                  <p className="text-xs text-muted-foreground">
                    {archiveLabel(r.type)} · {formatDate(r.documentDate)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="truncate">{r.customerName}</p>
                  {(r.status || r.notes) && (
                    <p className="truncate text-xs text-muted-foreground">
                      {[r.status, r.notes].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <p className="tabular-nums md:text-right">
                  {r.amount === null ? "—" : formatCurrency(r.amount, r.currency)}
                </p>
                <div className="flex items-center gap-2 md:justify-end">
                  {r.fileName && (
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={
                        <a
                          href={`/settings/archive/${r.id}/file`}
                          target="_blank"
                          rel="noopener"
                          title={r.fileName}
                        />
                      }
                    >
                      <Paperclip /> File
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/settings/archive/${r.id}/edit`} />}
                  >
                    Edit
                  </Button>
                  <DeleteDocumentDialog
                    label="archive record"
                    documentNumber={r.number}
                    onDelete={deleteArchiveRecord.bind(null, r.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {matching > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {page} of {Math.ceil(matching / PAGE_SIZE)} · {matching} records
          </span>
          <span className="flex gap-3">
            {page > 1 && <Link href={link({ type, page: page - 1 })}>Previous</Link>}
            {page * PAGE_SIZE < matching && <Link href={link({ type, page: page + 1 })}>Next</Link>}
          </span>
        </div>
      )}
    </div>
  );
}
