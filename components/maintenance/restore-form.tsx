"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signOutAfterRestore } from "@/lib/actions/maintenance";

export function RestoreForm() {
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [safetyCopy, setSafetyCopy] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/maintenance/restore", {
        method: "POST",
        body: new FormData(e.currentTarget),
      });
      const result = await response.json();
      if (!response.ok) setError(result.error);
      else setSafetyCopy(result.safetyCopy);
    } catch {
      setError("The restore did not finish. Check the data before trying again.");
    } finally {
      setPending(false);
    }
  }

  if (safetyCopy) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="font-medium">Restore complete.</p>
        <p className="text-muted-foreground">
          The previous data was saved as {safetyCopy}. Sign in again to continue.
        </p>
        <form action={signOutAfterRestore}>
          <Button type="submit">Sign in again</Button>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        Restoring replaces <strong>all</strong> current data with the backup, including users and
        passwords. Only restore files you downloaded from this page.
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="backupFile">Backup file (.dump)</Label>
        <Input id="backupFile" name="file" type="file" accept=".dump" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Type RESTORE to confirm</Label>
        <Input
          id="confirm"
          name="confirm"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" variant="destructive" disabled={pending || confirm !== "RESTORE"}>
          {pending ? <Loader2 className="animate-spin" /> : <RotateCcw />}
          {pending ? "Restoring…" : "Restore backup"}
        </Button>
      </div>
    </form>
  );
}
