"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Save, ScanText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { readArchiveFile, saveArchiveRecord } from "@/lib/actions/archive";
import { ARCHIVE_FILE_ACCEPT, ARCHIVE_TYPES, MAX_ARCHIVE_FILE_BYTES } from "@/lib/archive";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/lib/currency";

export type ArchiveFormValues = {
  type: string;
  number: string;
  documentDate: string;
  customerName: string;
  amount: string;
  currency: string;
  status: string;
  notes: string;
  ocrText: string;
  fileName: string | null;
};

const SELECT =
  "h-8 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function ArchiveForm({
  id,
  initial,
  customers,
}: {
  id?: string;
  initial?: Partial<ArchiveFormValues>;
  /** Suggestions only; old customers need not exist in Arcade. */
  customers: string[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState(initial?.ocrText ?? "");
  // Fields the user typed in are never overwritten by what OCR guesses.
  const typed = useRef(new Set<string>(Object.keys(initial ?? {})));
  const latestFile = useRef<File | undefined>(undefined);

  async function readFile(input: HTMLInputElement) {
    const form = input.form;
    const file = input.files?.[0];
    latestFile.current = file;
    setOcrText("");
    setReadNote(null);
    if (!form || !file) return setReading(false);
    if (file.size > MAX_ARCHIVE_FILE_BYTES) return setReadNote("The file is larger than 5MB");

    setReading(true);
    const data = new FormData();
    data.set("file", file);
    const result = await readArchiveFile(data).catch(() => ({
      error: "Couldn't read text from this file. You can still type the details.",
    }));
    if (latestFile.current !== file) return; // a newer file was chosen meanwhile
    setReading(false);
    if ("error" in result) return setReadNote(result.error);

    setOcrText(result.text);
    const filled = Object.entries(result.suggestions).filter(([name, value]) => {
      const field = form.elements.namedItem(name) as HTMLInputElement | null;
      if (!field || !value || typed.current.has(name)) return false;
      field.value = value;
      return true;
    });
    setReadNote(
      !result.text
        ? "No readable text found in this file."
        : filled.length
          ? `Filled ${filled.length} field${filled.length === 1 ? "" : "s"} from the scan. Please check them before saving.`
          : "Text read. No fields could be filled from it.",
    );
  }

  // Submitted by hand so a rejected entry keeps everything typed, including the chosen file.
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    const file = formData.get("file");
    if (file instanceof File && file.size > MAX_ARCHIVE_FILE_BYTES) {
      setError("The file is larger than 5MB");
      return;
    }
    startTransition(async () => {
      const result = await saveArchiveRecord(id ?? null, formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onInput={(e) => typed.current.add((e.target as HTMLInputElement).name)}
      className="max-w-3xl rounded-xl border bg-card p-5"
    >
      <div className="mb-4 rounded-lg border border-dashed p-4">
        <Field label="Scanned copy (PDF or image, max 5MB)" htmlFor="file">
          <Input
            id="file"
            name="file"
            type="file"
            accept={ARCHIVE_FILE_ACCEPT}
            onChange={(e) => readFile(e.target)}
          />
          <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {reading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ScanText className="size-3.5" />
            )}
            {reading
              ? "Reading text from the scan…"
              : (readNote ?? "The text is read automatically to fill in the details below.")}
          </p>
          {initial?.fileName && (
            <p className="text-xs text-muted-foreground">
              Current file: {initial.fileName}. Choose another to replace it.
            </p>
          )}
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Document type" htmlFor="type">
          <select id="type" name="type" defaultValue={initial?.type ?? "QUOTE"} className={SELECT}>
            {ARCHIVE_TYPES.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Document number" htmlFor="number">
          <Input id="number" name="number" defaultValue={initial?.number} required maxLength={100} />
        </Field>
        <Field label="Document date" htmlFor="documentDate">
          <Input
            id="documentDate"
            name="documentDate"
            type="date"
            defaultValue={initial?.documentDate}
            required
          />
        </Field>
        <Field label="Customer" htmlFor="customerName">
          <Input
            id="customerName"
            name="customerName"
            list="archive-customers"
            defaultValue={initial?.customerName}
            required
            maxLength={200}
          />
          <datalist id="archive-customers">
            {customers.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>
        <Field label="Amount (optional)" htmlFor="amount">
          <Input
            id="amount"
            name="amount"
            type="number"
            min="0"
            step="0.001"
            defaultValue={initial?.amount}
          />
        </Field>
        <Field label="Currency" htmlFor="currency">
          <select
            id="currency"
            name="currency"
            defaultValue={initial?.currency ?? DEFAULT_CURRENCY}
            className={SELECT}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status (optional)" htmlFor="status">
          <Input
            id="status"
            name="status"
            list="archive-statuses"
            defaultValue={initial?.status}
            maxLength={50}
          />
          <datalist id="archive-statuses">
            {["Accepted", "Completed", "Paid", "Unpaid", "Cancelled"].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes (optional)" htmlFor="notes">
            <Textarea id="notes" name="notes" rows={3} defaultValue={initial?.notes} maxLength={2000} />
          </Field>
        </div>
      </div>

      <input type="hidden" name="ocrText" value={ocrText} />
      {ocrText && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Text read from the scan</summary>
          <pre
            dir="auto"
            className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-xs"
          >
            {ocrText}
          </pre>
        </details>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <Button type="submit" disabled={pending || reading}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : id ? "Save changes" : "Add to archive"}
        </Button>
        <Button variant="ghost" nativeButton={false} render={<Link href="/settings/archive" />}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
