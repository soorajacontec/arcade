import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PurchaseOrdersTable } from "@/components/transactions/purchase-orders-table";

export default function PurchaseOrdersPage() {
  return (
    <div>
      <PageHeader
        icon={ClipboardList}
        tone="amber"
        title="Purchase orders"
        description="Customer POs received against accepted quotes."
      />
      <PurchaseOrdersTable />
    </div>
  );
}
