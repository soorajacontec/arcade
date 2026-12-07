import { z } from "zod";

export const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.coerce.number().positive("Must be greater than 0"),
  unit: z.string().default(""),
  unitPrice: z.coerce.number().min(0, "Must be 0 or more"),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export type LineItemInput = z.infer<typeof lineItemSchema>;

export const DISCOUNT_TYPES = ["PERCENT", "FIXED"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const discountSchema = z.object({
  discountType: z.enum(DISCOUNT_TYPES).default("PERCENT"),
  discountValue: z.coerce.number().min(0, "Must be 0 or more").default(0),
});

export type DiscountInput = z.infer<typeof discountSchema>;

export function calculateLineTotal(item: LineItemInput) {
  return item.quantity * item.unitPrice * (1 + item.taxRate / 100);
}

export function calculateTotals(
  items: LineItemInput[],
  discount?: DiscountInput,
) {
  const subtotal = round3(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0));
  const taxTotal = round3(
    items.reduce((sum, i) => sum + i.quantity * i.unitPrice * (i.taxRate / 100), 0),
  );

  const rawDiscount =
    !discount || discount.discountValue <= 0
      ? 0
      : discount.discountType === "PERCENT"
        ? subtotal * (discount.discountValue / 100)
        : discount.discountValue;

  const discountAmount = round3(Math.min(Math.max(rawDiscount, 0), subtotal + taxTotal));
  const total = round3(subtotal + taxTotal - discountAmount);

  return { subtotal, taxTotal, discountAmount, total };
}

function round3(n: number) {
  return Math.round(n * 1000) / 1000;
}
