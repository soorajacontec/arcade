"use client";

import { CalendarDays, Check, FileText, Hash, Loader2 } from "lucide-react";
import { EmptyState } from "@/components/ui-kit";
import { useState, useTransition } from "react";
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
import { createPurchaseOrder } from "@/lib/actions/purchase-orders";
import { isRedirectError } from "@/lib/is-redirect-error";
import { formatCurrency } from "@/lib/format";

export function PurchaseOrderForm({
  quotes,
  defaultQuoteId,
}: {
  quotes: {
    id: string;
    quoteNumber: string;
    total: string;
    currency: string;
    customerName: string;
  }[];
  defaultQuoteId?: string;
}) {
  const [quoteId, setQuoteId] = useState(defaultQuoteId ?? "");
  const [customerPoReference, setCustomerPoReference] = useState("");
  const [receivedDate, setReceivedDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!quoteId) {
      setError("Please select an accepted quote");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createPurchaseOrder({
          quoteId,
          customerPoReference,
          receivedDate: new Date(receivedDate),
          notes: notes || undefined,
        });
        if (result?.error) setError(result.error);
      } catch (err) {
        if (isRedirectError(err)) throw err;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  if (quotes.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No accepted quotes available"
        description="A quote must be marked Accepted before you can record a purchase order against it."
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label>
          <FileText className="size-3.5 text-muted-foreground" /> Accepted quote
        </Label>
        <Select value={quoteId} onValueChange={(value) => setQuoteId(value ?? "")}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a quote">
              {(value: string | null) => {
                const q = quotes.find((q) => q.id === value);
                return q
                  ? `${q.quoteNumber} · ${q.customerName} · ${formatCurrency(q.total, q.currency)}`
                  : "Select a quote";
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {quotes.map((q) => (
              <SelectItem key={q.id} value={q.id}>
                {q.quoteNumber} · {q.customerName} · {formatCurrency(q.total, q.currency)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="customerPoReference">Customer PO number</Label>
          <div className="relative">
            <Hash className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="customerPoReference"
              className="pl-8"
              value={customerPoReference}
              onChange={(e) => setCustomerPoReference(e.target.value)}
              placeholder="e.g. PO-4471"
              required
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="receivedDate">Received date</Label>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="receivedDate"
              type="date"
              className="pl-8"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              required
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Check />}
          {pending ? "Recording…" : "Record purchase order"}
        </Button>
      </div>
    </form>
  );
}
