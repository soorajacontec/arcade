"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PasswordField } from "@/components/users/password-fields";
import { resetUserPassword } from "@/lib/actions/account";

export function ResetPasswordDialog({ userId, username }: { userId: string; username: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = await resetUserPassword(userId, data);
        if (result?.error) return setError(result.error);
        toast.success(`Password reset for ${username}`);
        setOpen(false);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Reset password</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New password for {username}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <PasswordField name="password" label="New password (at least 8 characters)" />
          <PasswordField name="confirm" label="New password again" />
          <p className="text-xs text-muted-foreground">They will be signed out and need this to sign in.</p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Set password"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
