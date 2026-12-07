import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/ui-kit";
import { CustomerForm } from "@/components/customers/customer-form";
import { createCustomer } from "@/lib/actions/customers";

export default function NewCustomerPage() {
  return (
    <div>
      <PageHeader
        icon={UserPlus}
        tone="blue"
        title="New customer"
        description="Add a company you'll quote and invoice."
      />
      <Panel className="max-w-2xl">
        <CustomerForm action={createCustomer} />
      </Panel>
    </div>
  );
}
