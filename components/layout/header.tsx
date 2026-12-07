"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Brand } from "./brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ModeToggle } from "@/components/mode-toggle";
import { NavLinks, type NavCounts } from "./nav-links";
import { QuickSearch } from "./quick-search";
import { CreateMenu } from "./create-menu";

export function Header({
  isAdmin,
  counts,
  userMenu,
}: {
  isAdmin: boolean;
  counts: NavCounts;
  userMenu: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-4 sm:px-6 print:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center border-b px-5">
            <Brand />
          </div>
          <div className="py-4" onClick={() => setOpen(false)}>
            <NavLinks isAdmin={isAdmin} counts={counts} />
          </div>
        </SheetContent>
      </Sheet>

      <QuickSearch />
      <div className="flex-1" />
      <CreateMenu />
      <ModeToggle />
      {userMenu}
    </header>
  );
}
