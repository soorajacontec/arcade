import Link from "next/link";
import { FileText, Mail, Phone, Receipt, User, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { EmptyState } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";

export async function CustomersTable() {
  const customers = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { quotes: { where: CURRENT_QUOTE }, invoices: true } } },
  });

  if (customers.length === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <EmptyState
          icon={Users}
          title="No customers yet"
          description="Add a customer to start quoting and invoicing."
          action={
            <Button render={<Link href="/customers/new" />} nativeButton={false}>
              Add customer
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {customers.map((c) => (
        <Link
          key={c.id}
          href={`/customers/${c.id}`}
          className="group flex flex-col gap-4 rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {c.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{c.name}</p>
              {c.contactName && (
                <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  <User className="size-3" /> {c.contactName}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
            <p className="flex items-center gap-2 truncate">
              <Mail className="size-3.5 shrink-0" /> {c.email ?? "—"}
            </p>
            <p className="flex items-center gap-2 truncate">
              <Phone className="size-3.5 shrink-0" /> {c.phone ?? "—"}
            </p>
          </div>
          <div className="flex gap-2 border-t pt-3 text-xs">
            <span className="flex items-center gap-1.5 rounded-full bg-chart-4/10 px-2.5 py-1 font-medium text-chart-4">
              <FileText className="size-3" /> {c._count.quotes} quotes
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-chart-3/10 px-2.5 py-1 font-medium text-chart-3">
              <Receipt className="size-3" /> {c._count.invoices} invoices
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
