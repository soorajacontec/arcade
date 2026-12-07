"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/users/password-fields";
import { changeOwnPassword } from "@/lib/actions/account";
import { isRedirectError } from "@/lib/is-redirect-error";

export function ChangePasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Submitted by hand so a mistake doesn't clear what was typed.
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = await changeOwnPassword(data);
        if (result?.error) setError(result.error);
      } catch (err) {
        if (isRedirectError(err)) throw err;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <PasswordField name="current" label="Current password" autoComplete="current-password" />
      <PasswordField name="password" label="New password (at least 8 characters)" />
      <PasswordField name="confirm" label="New password again" />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <KeyRound />} Change password
        </Button>
      </div>
    </form>
  );
}
