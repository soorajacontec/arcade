import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { CustomersTable } from "@/components/transactions/customers-table";

export default function CustomersPage() {
  return (
    <div>
      <PageHeader
        icon={Users}
        tone="blue"
        title="Customers"
        description="The companies you quote and invoice."
        action={
          <Button render={<Link href="/customers/new" />} nativeButton={false}>
            <Plus /> New customer
          </Button>
        }
      />
      <CustomersTable />
    </div>
  );
}
