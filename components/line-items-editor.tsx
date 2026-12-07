"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  calculateTotals,
  type DiscountType,
  type LineItemInput,
} from "@/lib/validations/line-item";
import { formatCurrency } from "@/lib/format";

export type EditableLineItem = {
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  taxRate: string;
};

export const emptyLineItem: EditableLineItem = {
  description: "",
  quantity: "1",
  unit: "",
  unitPrice: "0",
  taxRate: "0",
};

export function LineItemsEditor({
  items,
  onChange,
  currency,
  discountType,
  discountValue,
  onDiscountTypeChange,
  onDiscountValueChange,
}: {
  items: EditableLineItem[];
  onChange: (items: EditableLineItem[]) => void;
  currency: string;
  discountType: DiscountType;
  discountValue: string;
  onDiscountTypeChange: (type: DiscountType) => void;
  onDiscountValueChange: (value: string) => void;
}) {
  function updateItem(index: number, patch: Partial<EditableLineItem>) {
    onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  function addItem() {
    onChange([...items, { ...emptyLineItem }]);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  const numericItems: LineItemInput[] = items.map((it) => ({
    description: it.description,
    quantity: Number(it.quantity) || 0,
    unit: it.unit,
    unitPrice: Number(it.unitPrice) || 0,
    taxRate: Number(it.taxRate) || 0,
  }));
  const totals = calculateTotals(numericItems, {
    discountType,
    discountValue: Number(discountValue) || 0,
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="hidden grid-cols-[1fr_70px_80px_110px_80px_110px_40px] gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid">
        <span>Description</span>
        <span>Qty</span>
        <span>Unit</span>
        <span>Unit Price</span>
        <span>Tax %</span>
        <span className="text-right">Line Total</span>
        <span />
      </div>

      {items.map((item, index) => {
        const lineTotal =
          (Number(item.quantity) || 0) *
          (Number(item.unitPrice) || 0) *
          (1 + (Number(item.taxRate) || 0) / 100);

        return (
          <div
            key={index}
            className="grid grid-cols-2 gap-2 rounded-md border p-3 sm:grid-cols-[1fr_70px_80px_110px_80px_110px_40px] sm:items-center sm:border-0 sm:p-0"
          >
            <Input
              className="col-span-2 sm:col-span-1"
              placeholder="Description"
              value={item.description}
              onChange={(e) => updateItem(index, { description: e.target.value })}
              required
            />
            <Input
              type="number"
              min="0"
              step="0.01"
              value={item.quantity}
              onChange={(e) => updateItem(index, { quantity: e.target.value })}
              required
            />
            <Input
              placeholder="e.g. pcs"
              value={item.unit}
              onChange={(e) => updateItem(index, { unit: e.target.value })}
            />
            <Input
              type="number"
              min="0"
              step="0.01"
              value={item.unitPrice}
              onChange={(e) => updateItem(index, { unitPrice: e.target.value })}
              required
            />
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={item.taxRate}
              onChange={(e) => updateItem(index, { taxRate: e.target.value })}
            />
            <span className="text-sm font-medium sm:text-right">
              {formatCurrency(lineTotal, currency)}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeItem(index)}
              disabled={items.length === 1}
              aria-label="Remove line item"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" onClick={addItem} className="self-start">
        <Plus className="h-4 w-4" /> Add line item
      </Button>

      <div className="ml-auto flex w-full max-w-xs flex-col gap-3 sm:max-w-64">
        <div className="flex items-center gap-2">
          <Label className="shrink-0 text-muted-foreground">Discount</Label>
          <Select
            value={discountType}
            onValueChange={(value) => onDiscountTypeChange((value as DiscountType) ?? "PERCENT")}
          >
            <SelectTrigger className="w-36">
              <SelectValue>
                {discountType === "PERCENT" ? "Percent (%)" : "Fixed amount"}
              </SelectValue>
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
            onChange={(e) => onDiscountValueChange(e.target.value)}
            className="w-24"
          />
        </div>

        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatCurrency(totals.subtotal, currency)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax</span>
            <span>{formatCurrency(totals.taxTotal, currency)}</span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>-{formatCurrency(totals.discountAmount, currency)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatCurrency(totals.total, currency)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
