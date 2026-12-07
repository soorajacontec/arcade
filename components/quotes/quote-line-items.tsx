"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EditableLineItem } from "@/components/line-items-editor";
import { emptyLineItem } from "@/components/line-items-editor";
import { formatCurrency } from "@/lib/format";

export function lineSubtotal(item: EditableLineItem) {
  return (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
}

export function QuoteLineItems({
  items,
  onChange,
  currency,
}: {
  items: EditableLineItem[];
  onChange: (items: EditableLineItem[]) => void;
  currency: string;
}) {
  function update(index: number, patch: Partial<EditableLineItem>) {
    onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  return (
    <div
      className="flex flex-col gap-3"
      // Enter on the last row starts a new one instead of submitting the quote.
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        if (e.target.closest("[data-last-item]")) onChange([...items, { ...emptyLineItem }]);
      }}
      // Selecting on focus lets typing replace the default 0 / 1.
      onFocus={(e) => {
        if (e.target instanceof HTMLInputElement && e.target.type === "number") e.target.select();
      }}
    >
      {items.map((item, index) => {
        const total = lineSubtotal(item) * (1 + (Number(item.taxRate) || 0) / 100);
        return (
          <div
            key={index}
            data-last-item={index === items.length - 1 ? "" : undefined}
            className="group rounded-xl border bg-background p-3 transition-shadow focus-within:shadow-sm focus-within:ring-1 focus-within:ring-ring/40"
          >
            <div className="flex items-start gap-3">
              <span className="mt-1.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                {index + 1}
              </span>
              <Input
                placeholder="Item or service description"
                value={item.description}
                onChange={(e) => update(index, { description: e.target.value })}
                required
                className="h-9 flex-1 border-transparent bg-transparent px-2 text-sm font-medium shadow-none focus-visible:border-input"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                disabled={items.length === 1}
                aria-label={`Remove line item ${index + 1}`}
              >
                <Trash2 />
              </Button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-3 pl-9 sm:grid-cols-5">
              <Field label="Qty">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.quantity}
                  onChange={(e) => update(index, { quantity: e.target.value })}
                  required
                />
              </Field>
              <Field label="Unit">
                <Input
                  placeholder="pcs"
                  value={item.unit}
                  onChange={(e) => update(index, { unit: e.target.value })}
                />
              </Field>
              <Field label="Unit price">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) => update(index, { unitPrice: e.target.value })}
                  required
                />
              </Field>
              <Field label="Tax %">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={item.taxRate}
                  onChange={(e) => update(index, { taxRate: e.target.value })}
                />
              </Field>
              <div className="col-span-2 flex flex-col justify-end sm:col-span-1">
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Line total
                </span>
                <span className="flex h-8 items-center text-sm font-semibold tabular-nums">
                  {formatCurrency(total, currency)}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        className="h-10 border-dashed text-muted-foreground"
        onClick={() => onChange([...items, { ...emptyLineItem }])}
      >
        <Plus /> Add line item
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
