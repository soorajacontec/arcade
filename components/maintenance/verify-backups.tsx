"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Verification } from "@/lib/backup";
import { cn } from "@/lib/utils";

type Outcome = { ok: boolean; detail: string };

async function verify(body: FormData): Promise<Outcome> {
  try {
    const response = await fetch("/api/maintenance/verify", { method: "POST", body });
    const result = await response.json();
    return response.ok ? result : { ok: false, detail: result.error };
  } catch {
    return { ok: false, detail: "The check could not be run." };
  }
}

function Result({ ok, detail }: Outcome) {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <p
      role="status"
      className={cn(
        "flex items-start gap-1.5 text-xs",
        ok ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
      )}
    >
      <Icon className="mt-px size-3.5 shrink-0" />
      <span>
        {ok ? "Verified: " : "Not verified: "}
        {detail}
      </span>
    </p>
  );
}

/** Checks a backup file from your computer without restoring it. */
export function VerifyFile() {
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  async function check(file: File | undefined) {
    setOutcome(null);
    if (!file) return;
    setPending(true);
    const body = new FormData();
    body.set("file", file);
    setOutcome(await verify(body));
    setPending(false);
  }

  return (
    <div className="mt-4 flex flex-col gap-2 border-t pt-3">
      <Label htmlFor="verifyFile">Verify a downloaded backup (nothing is changed)</Label>
      <Input
        id="verifyFile"
        type="file"
        accept=".dump"
        disabled={pending}
        onChange={(e) => check(e.target.files?.[0])}
      />
      {pending && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Test-restoring…
        </p>
      )}
      {outcome && <Result {...outcome} />}
    </div>
  );
}

export function StoredBackups({
  copies,
}: {
  copies: { name: string; size: number; verification: Verification | null }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [failures, setFailures] = useState<Record<string, Outcome>>({});

  async function check(name: string) {
    setBusy(name);
    const body = new FormData();
    body.set("name", name);
    const outcome = await verify(body);
    setFailures((f) => ({ ...f, [name]: outcome }));
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="mt-4 border-t pt-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Stored on this server</p>
      <ul className="flex flex-col gap-3 text-sm">
        {copies.map((c) => {
          const outcome = failures[c.name] ?? c.verification;
          return (
            <li key={c.name} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-3">
                <a
                  href={`/api/maintenance/backup?file=${c.name}`}
                  download
                  className="min-w-0 truncate underline underline-offset-2"
                >
                  {c.name}
                </a>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-muted-foreground">
                    {Math.max(1, Math.round(c.size / 1024))} KB
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => check(c.name)}
                    aria-label={`Verify ${c.name}`}
                  >
                    {busy === c.name ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Verify
                  </Button>
                </span>
              </div>
              {outcome ? (
                <Result {...outcome} />
              ) : (
                <p className="text-xs text-muted-foreground">Not checked yet</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
