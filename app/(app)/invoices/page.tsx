import Link from "next/link";
import { Plus, Receipt } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { InvoicesTable } from "@/components/transactions/invoices-table";

export default function InvoicesPage() {
  return (
    <div>
      <PageHeader
        icon={Receipt}
        tone="green"
        title="Invoices"
        description="Billing and payment progress."
        action={
          <Button render={<Link href="/invoices/new" />} nativeButton={false}>
            <Plus /> New invoice
          </Button>
        }
      />
      <InvoicesTable />
    </div>
  );
}
