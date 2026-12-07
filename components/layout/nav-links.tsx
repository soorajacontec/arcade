"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  History,
  FileText,
  LayoutDashboard,
  Receipt,
  Settings,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

const GROUPS: { label: string; items: NavItem[]; adminOnly?: boolean }[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Home", icon: LayoutDashboard }],
  },
  {
    label: "Sales",
    items: [
      { href: "/quotes", label: "Quotes", icon: FileText },
      { href: "/purchase-orders", label: "Purchase orders", icon: ClipboardList },
      { href: "/invoices", label: "Invoices", icon: Receipt },
      { href: "/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Admin",
    adminOnly: true,
    items: [
      { href: "/settings/users", label: "Settings", icon: Settings },
      { href: "/settings/log", label: "Log", icon: History },
      { href: "/settings/maintenance", label: "Maintenance", icon: Wrench },
    ],
  },
];

/** Open-document counts shown next to a nav item, keyed by href. */
export type NavCounts = Partial<Record<string, number>>;

export function NavLinks({ isAdmin, counts }: { isAdmin: boolean; counts?: NavCounts }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5 px-3">
      {GROUPS.filter((g) => !g.adminOnly || isAdmin).map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          {group.label !== "Overview" && (
            <p className="px-3 pb-1 text-[11px] font-medium text-muted-foreground">{group.label}</p>
          )}
          {group.items.map(({ href, label, icon: Icon }) => {
            const within = (root: string) => pathname === root || pathname.startsWith(root + "/");
            // "Settings" covers every settings page that doesn't have its own nav item.
            const active =
              href === "/settings/users"
                ? within("/settings") && !within("/settings/log") && !within("/settings/maintenance")
                : within(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/10 font-semibold text-highlight dark:bg-primary/25"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
                {!!counts?.[href] && (
                  <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
                    {counts[href]}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
