"use client";

import Link from "next/link";
import { FileText, Plus, Receipt, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ITEMS = [
  { href: "/quotes/new", label: "New quote", icon: FileText },
  { href: "/invoices/new", label: "New invoice", icon: Receipt },
  { href: "/customers/new", label: "New customer", icon: UserPlus },
];

export function CreateMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button />}>
        <Plus /> Create
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <DropdownMenuItem key={href} render={<Link href={href} />}>
            <Icon /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
