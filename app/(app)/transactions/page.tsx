import Link from "next/link";
import { Plus, Workflow } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { TabNav, type TransactionTab } from "@/components/transactions/tab-nav";
import { CustomersTable } from "@/components/transactions/customers-table";
import { QuotesTable } from "@/components/transactions/quotes-table";
import { PurchaseOrdersTable } from "@/components/transactions/purchase-orders-table";
import { InvoicesTable } from "@/components/transactions/invoices-table";

const TAB_META: Record<
  TransactionTab,
  { description: string; newHref?: string; newLabel?: string }
> = {
  customers: {
    description: "Manage the customers you quote and invoice.",
    newHref: "/customers/new",
    newLabel: "New customer",
  },
  quotes: {
    description: "Quotes prepared for customers.",
    newHref: "/quotes/new",
    newLabel: "New quote",
  },
  "purchase-orders": {
    description: "Customer purchase orders received against accepted quotes.",
  },
  invoices: {
    description: "Invoices billed to customers.",
    newHref: "/invoices/new",
    newLabel: "New invoice",
  },
};

function isTransactionTab(value: unknown): value is TransactionTab {
  return (
    value === "customers" ||
    value === "quotes" ||
    value === "purchase-orders" ||
    value === "invoices"
  );
}

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/transactions">) {
  const params = await searchParams;
  const tab = isTransactionTab(params.tab) ? params.tab : "quotes";
  const meta = TAB_META[tab];

  return (
    <div>
      <PageHeader
        icon={Workflow}
        tone="blue"
        title="Transactions"
        description={meta.description}
        action={
          meta.newHref && (
            <Button render={<Link href={meta.newHref} />} nativeButton={false}>
              <Plus className="h-4 w-4" /> {meta.newLabel}
            </Button>
          )
        }
      />

      <TabNav active={tab} />

      <div className="mt-5">
        {tab === "customers" && <CustomersTable />}
        {tab === "quotes" && <QuotesTable />}
        {tab === "purchase-orders" && <PurchaseOrdersTable />}
        {tab === "invoices" && <InvoicesTable />}
      </div>
    </div>
  );
}
