import Link from "next/link";
import { History, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui-kit";

const PAGE_SIZE = 50;

const when = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: process.env.APP_TIME_ZONE || "Asia/Qatar",
});

export default async function LogPage({ searchParams }: PageProps<"/settings/log">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const where: Prisma.ActivityLogWhereInput = q
    ? {
        OR: (["userName", "action", "details"] as const).map((field) => ({
          [field]: { contains: q, mode: "insensitive" },
        })),
      }
    : {};

  const [entries, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.activityLog.count({ where }),
  ]);

  const link = (n: number) => `/settings/log?${new URLSearchParams({ q, page: String(n) })}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <p className="text-sm text-muted-foreground">
            {total} entr{total === 1 ? "y" : "ies"} · times shown in Qatar time
          </p>
          <form action="/settings/log" className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              key={q}
              name="q"
              defaultValue={q}
              placeholder="Search user, action or number…"
              className="h-9 pl-8"
            />
          </form>
        </div>
        {entries.length === 0 ? (
          <EmptyState icon={History} title={q ? "Nothing matches" : "No activity recorded yet"} />
        ) : (
          <ul className="divide-y">
            {entries.map((e) => (
              <li
                key={e.id}
                className="grid gap-x-4 gap-y-1 px-4 py-2.5 text-sm md:grid-cols-[12rem_9rem_14rem_minmax(0,1fr)]"
              >
                <time dateTime={e.createdAt.toISOString()} className="text-muted-foreground">
                  {when.format(e.createdAt)}
                </time>
                <span className="truncate font-medium">{e.userName}</span>
                <span>{e.action}</span>
                <span className="break-words text-muted-foreground">{e.details}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {page} of {Math.ceil(total / PAGE_SIZE)}
          </span>
          <span className="flex gap-3">
            {page > 1 && <Link href={link(page - 1)}>Newer</Link>}
            {page * PAGE_SIZE < total && <Link href={link(page + 1)}>Older</Link>}
          </span>
        </div>
      )}
    </div>
  );
}
