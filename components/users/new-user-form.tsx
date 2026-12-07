"use client";

import { useActionState, useRef } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, UserPlus, UserRound, AtSign, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createUser } from "@/lib/actions/users";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  SALES: "Sales",
  ACCOUNTS: "Accounts",
  MANAGER: "Manager",
};

export function NewUserForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: Awaited<ReturnType<typeof createUser>>, formData: FormData) => {
      const result = await createUser(prev, formData);
      if (!result?.error) {
        toast.success("User created");
        formRef.current?.reset();
      }
      return result;
    },
    undefined,
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="name" name="name" className="pl-8" required />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="username" name="username" type="text" className="pl-8" required minLength={3} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="password" name="password" type="password" className="pl-8" required minLength={8} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="role">
            <ShieldCheck className="size-3.5 text-muted-foreground" /> Role
          </Label>
          <Select name="role" defaultValue="SALES">
            <SelectTrigger id="role" className="w-full">
              <SelectValue>
                {(value: string | null) => ROLE_LABELS[value ?? "SALES"]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ADMIN">Admin</SelectItem>
              <SelectItem value="SALES">Sales</SelectItem>
              <SelectItem value="ACCOUNTS">Accounts</SelectItem>
              <SelectItem value="MANAGER">Manager</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <UserPlus />}
          {pending ? "Creating…" : "Create user"}
        </Button>
      </div>
    </form>
  );
}
