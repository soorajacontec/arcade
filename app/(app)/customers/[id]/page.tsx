import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Receipt, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { StatusBadge } from "@/components/status-badge";
import { DocLink, EmptyState, Panel } from "@/components/ui-kit";
import { CustomerForm } from "@/components/customers/customer-form";
import { updateCustomer } from "@/lib/actions/customers";
import { formatCurrency, formatDate } from "@/lib/format";

export default async function CustomerDetailPage({
  params,
}: PageProps<"/customers/[id]">) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      quotes: { where: CURRENT_QUOTE, orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!customer) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/customers"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All customers
        </Link>
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
            {customer.name.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{customer.name}</h1>
            <p className="text-sm text-muted-foreground">
              {customer.quotes.length} quote{customer.quotes.length === 1 ? "" : "s"} ·{" "}
              {customer.invoices.length} invoice{customer.invoices.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel icon={UserRound} tone="blue" title="Details" className="lg:col-span-1">
          <CustomerForm
            action={updateCustomer.bind(null, customer.id)}
            defaultValues={{
              name: customer.name,
              contactName: customer.contactName,
              email: customer.email,
              phone: customer.phone,
              address: customer.address,
            }}
          />
        </Panel>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel icon={FileText} tone="violet" title="Quotes" bodyClassName="p-3">
            {customer.quotes.length === 0 ? (
              <EmptyState icon={FileText} title="No quotes yet" />
            ) : (
              <div className="flex flex-col gap-2">
                {customer.quotes.map((q) => (
                  <DocLink
                    key={q.id}
                    href={`/quotes/${q.id}`}
                    icon={FileText}
                    tone="violet"
                    title={q.quoteNumber}
                    subtitle={`${formatDate(q.issueDate)} · ${formatCurrency(q.total, q.currency)}`}
                    trailing={<StatusBadge status={q.status} />}
                  />
                ))}
              </div>
            )}
          </Panel>

          <Panel icon={Receipt} tone="green" title="Invoices" bodyClassName="p-3">
            {customer.invoices.length === 0 ? (
              <EmptyState icon={Receipt} title="No invoices yet" />
            ) : (
              <div className="flex flex-col gap-2">
                {customer.invoices.map((inv) => (
                  <DocLink
                    key={inv.id}
                    href={`/invoices/${inv.id}`}
                    icon={Receipt}
                    tone="green"
                    title={inv.invoiceNumber}
                    subtitle={`${formatDate(inv.issueDate)} · ${formatCurrency(inv.total, inv.currency)}`}
                    trailing={<StatusBadge status={inv.status} />}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
