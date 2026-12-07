"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, FileCog, History, UsersRound, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/settings/users", label: "Users", icon: UsersRound },
  { href: "/settings/templates", label: "Templates", icon: FileCog },
  { href: "/settings/archive", label: "Archive", icon: Archive },
  { href: "/settings/log", label: "Log", icon: History },
  { href: "/settings/maintenance", label: "Maintenance", icon: Wrench },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border bg-card p-1 shadow-xs">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              active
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
