import { NavLinks, type NavCounts } from "./nav-links";
import { Brand } from "./brand";

export function Sidebar({ isAdmin, counts }: { isAdmin: boolean; counts: NavCounts }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col print:hidden">
      <div className="flex h-14 items-center px-5">
        <Brand />
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        <NavLinks isAdmin={isAdmin} counts={counts} />
      </div>
    </aside>
  );
}
