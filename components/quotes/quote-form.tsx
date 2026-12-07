"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarDays,
  Check,
  Coins,
  Hash,
  ListChecks,
  Loader2,
  NotebookPen,
  Percent,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuoteLineItems } from "@/components/quotes/quote-line-items";
import { QuotePreview, type PreviewCustomer } from "@/components/quotes/quote-preview";
import type { DocumentSettings } from "@/lib/settings";
import { emptyLineItem, type EditableLineItem } from "@/components/line-items-editor";
import { createQuote, updateQuote } from "@/lib/actions/quotes";
import { isRedirectError } from "@/lib/is-redirect-error";
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from "@/lib/currency";
import { calculateTotals, type DiscountType } from "@/lib/validations/line-item";
import { formatCurrency } from "@/lib/format";

export type QuoteFormInitial = {
  quoteNumber: string;
  customerId: string;
  currency: CurrencyCode;
  issueDate: string;
  expiryDate: string;
  notes: string;
  remarks: string;
  discountType: DiscountType;
  discountValue: string;
  items: EditableLineItem[];
};

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold leading-none">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

const VALIDITY_DAYS = 30;

function addDays(date: string, days: number) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function QuoteForm({
  settings,
  customers,
  suggestedQuoteNumber,
  quoteId,
  initial,
}: {
  settings: DocumentSettings;
  customers: PreviewCustomer[];
  suggestedQuoteNumber?: string;
  /** When set, the form edits that quote instead of creating a new one. */
  quoteId?: string;
  initial?: QuoteFormInitial;
}) {
  const isEdit = !!quoteId;
  const [quoteNumber, setQuoteNumber] = useState(initial?.quoteNumber ?? suggestedQuoteNumber ?? "");
  const [customerId, setCustomerId] = useState(initial?.customerId ?? "");
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? DEFAULT_CURRENCY);
  const [issueDate, setIssueDate] = useState(
    initial?.issueDate ?? new Date().toISOString().slice(0, 10),
  );
  // New quotes stay valid for 30 days from issue until the user picks a date (or clears it).
  const [expiryInput, setExpiryDate] = useState<string | null>(initial?.expiryDate ?? null);
  const expiryDate = expiryInput ?? addDays(issueDate, VALIDITY_DAYS);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [remarks, setRemarks] = useState(initial?.remarks ?? "");
  const [items, setItems] = useState<EditableLineItem[]>(
    initial?.items.length ? initial.items : [{ ...emptyLineItem }],
  );
  const [discountType, setDiscountType] = useState<DiscountType>(initial?.discountType ?? "PERCENT");
  const [discountValue, setDiscountValue] = useState(initial?.discountValue ?? "0");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const totals = useMemo(
    () =>
      calculateTotals(
        items.map((it) => ({
          description: it.description,
          quantity: Number(it.quantity) || 0,
          unit: it.unit,
          unitPrice: Number(it.unitPrice) || 0,
          taxRate: Number(it.taxRate) || 0,
        })),
        { discountType, discountValue: Number(discountValue) || 0 },
      ),
    [items, discountType, discountValue],
  );

  const customer = customers.find((c) => c.id === customerId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!customerId) {
      setError("Please select a customer");
      return;
    }

    const payload = {
      quoteNumber,
      customerId,
      currency,
      issueDate: new Date(issueDate),
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      notes: notes || undefined,
      remarks: remarks || undefined,
      discountType,
      discountValue: Number(discountValue) || 0,
      lineItems: items.map((it) => ({
        description: it.description,
        quantity: Number(it.quantity),
        unit: it.unit,
        unitPrice: Number(it.unitPrice),
        taxRate: Number(it.taxRate),
      })),
    };

    startTransition(async () => {
      try {
        const result = quoteId ? await updateQuote(quoteId, payload) : await createQuote(payload);
        if (result?.error) setError(result.error);
      } catch (err) {
        if (isRedirectError(err)) throw err;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <Section icon={Users} title="Quotation details" description="Who it's for and when.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="quoteNumber">Quotation number</Label>
              <div className="relative">
                <Hash className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="quoteNumber"
                  className="pl-8"
                  value={quoteNumber}
                  onChange={(e) => setQuoteNumber(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Customer</Label>
              <Select value={customerId} onValueChange={(v) => setCustomerId(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a customer">
                    {(value: string | null) =>
                      customers.find((c) => c.id === value)?.name ?? "Select a customer"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="issueDate">Issue date</Label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="issueDate"
                  type="date"
                  className="pl-8"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="expiryDate">Valid until</Label>
              <div className="relative">
                <CalendarClock className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="expiryDate"
                  type="date"
                  className="pl-8"
                  min={issueDate}
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>
          </div>
        </Section>

        <Section icon={ListChecks} title="Line items" description="Products and services being quoted.">
          <QuoteLineItems items={items} onChange={setItems} currency={currency} />
        </Section>

        <Section icon={Coins} title="Currency & discount">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>
                <Coins className="size-3.5 text-muted-foreground" /> Currency
              </Label>
              <Select
                value={currency}
                onValueChange={(v) => setCurrency((v as CurrencyCode) ?? DEFAULT_CURRENCY)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{currency}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>
                <Percent className="size-3.5 text-muted-foreground" /> Discount
              </Label>
              <div className="flex gap-2">
                <Select
                  value={discountType}
                  onValueChange={(v) => setDiscountType((v as DiscountType) ?? "PERCENT")}
                >
                  <SelectTrigger className="w-32 shrink-0">
                    <SelectValue>{discountType === "PERCENT" ? "Percent" : "Fixed"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENT">Percent (%)</SelectItem>
                    <SelectItem value="FIXED">Fixed amount</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  aria-label="Discount value"
                />
              </div>
            </div>
          </div>
        </Section>

        <Section icon={NotebookPen} title="Notes & remarks">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                rows={4}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </div>
        </Section>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-lg">
          <div>
            <p className="text-xs text-muted-foreground">
              Total · {items.length} item{items.length === 1 ? "" : "s"}
            </p>
            <p className="text-xl font-bold tabular-nums">
              {formatCurrency(totals.total, currency)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href={isEdit ? `/quotes/${quoteId}` : "/quotes"} />}
            >
              <X /> Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Check />}
              {pending ? "Saving…" : isEdit ? "Save changes" : "Create quote"}
            </Button>
          </div>
          {error && (
            <p className="w-full rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>

      <aside className="min-w-0 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
        <p className="mb-2 text-xs text-muted-foreground">Preview</p>
        <QuotePreview
          settings={settings}
          quoteNumber={quoteNumber}
          customer={customer}
          currency={currency}
          issueDate={issueDate}
          expiryDate={expiryDate}
          items={items}
          totals={totals}
          notes={notes}
          remarks={remarks}
        />
      </aside>
    </form>
  );
}
