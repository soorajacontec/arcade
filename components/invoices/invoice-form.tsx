"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarDays,
  Check,
  Coins,
  Link2,
  ListChecks,
  Loader2,
  NotebookPen,
  Percent,
  Receipt,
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
import { emptyLineItem, type EditableLineItem } from "@/components/line-items-editor";
import { createInvoice } from "@/lib/actions/invoices";
import { isRedirectError } from "@/lib/is-redirect-error";
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from "@/lib/currency";
import { calculateTotals, type DiscountType } from "@/lib/validations/line-item";
import { formatCurrency } from "@/lib/format";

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

export function InvoiceForm({
  customers,
  defaultCustomerId,
  defaultQuoteId,
  defaultPurchaseOrderId,
  defaultLineItems,
  defaultCurrency,
  defaultDiscountType,
  defaultDiscountValue,
  sourceLabel,
}: {
  customers: { id: string; name: string }[];
  defaultCustomerId?: string;
  defaultQuoteId?: string;
  defaultPurchaseOrderId?: string;
  defaultLineItems?: EditableLineItem[];
  defaultCurrency?: CurrencyCode;
  defaultDiscountType?: DiscountType;
  defaultDiscountValue?: string;
  sourceLabel?: string;
}) {
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency ?? DEFAULT_CURRENCY);
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<EditableLineItem[]>(
    defaultLineItems && defaultLineItems.length > 0
      ? defaultLineItems
      : [{ ...emptyLineItem }],
  );
  const [discountType, setDiscountType] = useState<DiscountType>(
    defaultDiscountType ?? "PERCENT",
  );
  const [discountValue, setDiscountValue] = useState(defaultDiscountValue ?? "0");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!customerId) {
      setError("Please select a customer");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createInvoice({
          customerId,
          currency,
          quoteId: defaultQuoteId,
          purchaseOrderId: defaultPurchaseOrderId,
          issueDate: new Date(issueDate),
          dueDate: dueDate ? new Date(dueDate) : undefined,
          notes: notes || undefined,
          discountType,
          discountValue: Number(discountValue) || 0,
          lineItems: items.map((it) => ({
            description: it.description,
            quantity: Number(it.quantity),
            unit: it.unit,
            unitPrice: Number(it.unitPrice),
            taxRate: Number(it.taxRate),
          })),
        });
        if (result?.error) setError(result.error);
      } catch (err) {
        if (isRedirectError(err)) throw err;
        setError("Something went wrong. Please try again.");
      }
    });
  }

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
  const customerName = customers.find((c) => c.id === customerId)?.name;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
    >
      <div className="flex flex-col gap-6">
        {sourceLabel && (
          <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
            <Link2 className="size-4 text-primary" />
            <span>
              Billing against <span className="font-semibold">{sourceLabel}</span>
            </span>
          </div>
        )}

        <Section icon={Users} title="Invoice details" description="Who is being billed and when.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label>Customer</Label>
              <Select
                value={customerId}
                onValueChange={(value) => setCustomerId(value ?? "")}
                disabled={!!defaultCustomerId}
              >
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
              <Label htmlFor="dueDate">Due date</Label>
              <div className="relative">
                <CalendarClock className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="dueDate"
                  type="date"
                  className="pl-8"
                  min={issueDate}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          </div>
        </Section>

        <Section icon={ListChecks} title="Line items" description="Products and services being billed.">
          <QuoteLineItems items={items} onChange={setItems} currency={currency} />
        </Section>

        <Section icon={NotebookPen} title="Notes">
          <Textarea
            id="notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            aria-label="Notes"
          />
        </Section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-5 py-3">
            <Receipt className="size-4 text-primary" />
            <h2 className="text-sm font-semibold">Summary</h2>
          </div>
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-2">
              <Label>
                <Coins className="size-3.5 text-muted-foreground" /> Currency
              </Label>
              <Select
                value={currency}
                onValueChange={(value) => setCurrency((value as CurrencyCode) ?? DEFAULT_CURRENCY)}
                disabled={!!defaultCurrency}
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

            <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
              <Row label="Customer" value={customerName ?? "—"} />
              <Row label="Items" value={String(items.length)} />
              <Row label="Subtotal" value={formatCurrency(totals.subtotal, currency)} />
              <Row label="Tax" value={formatCurrency(totals.taxTotal, currency)} />
              {totals.discountAmount > 0 && (
                <Row label="Discount" value={`-${formatCurrency(totals.discountAmount, currency)}`} />
              )}
            </dl>
            <div className="flex items-baseline justify-between rounded-xl bg-primary/5 px-4 py-3">
              <span className="text-sm font-medium">Total</span>
              <span className="text-xl font-semibold tabular-nums text-primary">
                {formatCurrency(totals.total, currency)}
              </span>
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2">
              <Button type="submit" size="lg" disabled={pending} className="h-10">
                {pending ? <Loader2 className="animate-spin" /> : <Check />}
                {pending ? "Creating…" : "Create invoice"}
              </Button>
              <Button variant="ghost" nativeButton={false} render={<Link href="/invoices" />}>
                <X /> Cancel
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}
