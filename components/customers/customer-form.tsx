"use client";

import { useActionState } from "react";
import { Building2, Loader2, Mail, MapPin, Phone, Save, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions/customers";

const ICON =
  "pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground";

export function CustomerForm({
  action,
  defaultValues,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  defaultValues?: {
    name: string;
    contactName: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Company name</Label>
          <div className="relative">
            <Building2 className={ICON} />
            <Input id="name" name="name" className="pl-8" defaultValue={defaultValues?.name} required />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="contactName">Contact name</Label>
          <div className="relative">
            <UserRound className={ICON} />
            <Input
              id="contactName"
              name="contactName"
              className="pl-8"
              defaultValue={defaultValues?.contactName ?? ""}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className={ICON} />
            <Input
              id="email"
              name="email"
              type="email"
              className="pl-8"
              defaultValue={defaultValues?.email ?? ""}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">Phone</Label>
          <div className="relative">
            <Phone className={ICON} />
            <Input id="phone" name="phone" className="pl-8" defaultValue={defaultValues?.phone ?? ""} />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="address">
          <MapPin className="size-3.5 text-muted-foreground" /> Address
        </Label>
        <Textarea
          id="address"
          name="address"
          rows={3}
          defaultValue={defaultValues?.address ?? ""}
        />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : "Save customer"}
        </Button>
      </div>
    </form>
  );
}
