import { ShieldCheck, UserPlus, UsersRound } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ResetPasswordDialog } from "@/components/users/reset-password-dialog";
import { Panel } from "@/components/ui-kit";
import { NewUserForm } from "@/components/users/new-user-form";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const ROLE_STYLES: Record<string, string> = {
  ADMIN: "bg-primary/10 text-primary",
  SALES: "bg-chart-1/10 text-chart-1",
  ACCOUNTS: "bg-chart-3/10 text-chart-3",
  MANAGER: "bg-chart-4/10 text-chart-4",
};

export default async function UsersSettingsPage() {
  const [users, session] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    auth(),
  ]);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Panel
        icon={UsersRound}
        tone="blue"
        title="All users"
        description={`${users.length} staff account${users.length === 1 ? "" : "s"}`}
        bodyClassName="p-0"
      >
        <ul className="divide-y">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-4 px-5 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                {u.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  @{u.username} · joined {formatDate(u.createdAt)}
                </p>
              </div>
              <span
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                  ROLE_STYLES[u.role],
                )}
              >
                {u.role === "ADMIN" && <ShieldCheck className="size-3" />}
                {u.role}
              </span>
              {u.id === session?.user.id ? (
                <Link href="/account" className="text-xs underline underline-offset-2">
                  Change password
                </Link>
              ) : (
                <ResetPasswordDialog userId={u.id} username={u.username} />
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel icon={UserPlus} tone="green" title="Add user" description="Create a new staff login.">
        <NewUserForm />
      </Panel>
    </div>
  );
}
