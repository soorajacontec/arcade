import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { UserMenu } from "@/components/layout/user-menu";
import { SiteBanner } from "@/components/maintenance/site-banner";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, quotes, purchaseOrders, invoices] = await Promise.all([
    auth(),
    prisma.quote.count({ where: { ...CURRENT_QUOTE, status: "SENT" } }),
    prisma.purchaseOrder.count({ where: { status: { not: "CANCELLED" }, invoices: { none: {} } } }),
    prisma.invoice.count({ where: { status: { in: ["SENT", "OVERDUE"] } } }),
  ]);
  const isAdmin = session?.user.role === "ADMIN";
  const counts = {
    "/quotes": quotes,
    "/purchase-orders": purchaseOrders,
    "/invoices": invoices,
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar isAdmin={isAdmin} counts={counts} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header
          isAdmin={isAdmin}
          counts={counts}
          userMenu={
            <UserMenu
              name={session?.user.name}
              username={session?.user.username}
              role={session?.user.role ?? ""}
            />
          }
        />
        <SiteBanner />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
