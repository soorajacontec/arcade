import Link from "next/link";
import { Users, FileText, ClipboardList, Receipt, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type TransactionTab = "customers" | "quotes" | "purchase-orders" | "invoices";

export const TABS: {
  key: TransactionTab;
  label: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { key: "customers", label: "Customers", icon: Users, color: "text-chart-1" },
  { key: "quotes", label: "Quotes", icon: FileText, color: "text-chart-4" },
  { key: "purchase-orders", label: "Purchase Orders", icon: ClipboardList, color: "text-chart-2" },
  { key: "invoices", label: "Invoices", icon: Receipt, color: "text-chart-3" },
];

export function TabNav({ active }: { active: TransactionTab }) {
  return (
    <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border bg-card p-1 shadow-xs">
      {TABS.map(({ key, label, icon: Icon }) => {
        const isActive = key === active;
        return (
          <Link
            key={key}
            href={`/transactions?tab=${key}`}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
