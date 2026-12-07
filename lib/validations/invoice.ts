import { z } from "zod";
import { lineItemSchema, discountSchema } from "./line-item";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";

const currencyCodes = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

export const invoiceSchema = z
  .object({
    customerId: z.string().min(1, "Customer is required"),
    currency: z.enum(currencyCodes),
    quoteId: z.string().optional(),
    purchaseOrderId: z.string().optional(),
    issueDate: z.coerce.date(),
    dueDate: z.coerce.date().optional(),
    notes: z.string().optional(),
    lineItems: z.array(lineItemSchema).min(1, "Add at least one line item"),
  })
  .extend(discountSchema.shape);

export type InvoiceInput = z.infer<typeof invoiceSchema>;

export const paymentSchema = z.object({
  amount: z.coerce.number().positive("Must be greater than 0"),
  paidDate: z.coerce.date(),
  method: z.string().optional(),
  reference: z.string().optional(),
});

export type PaymentInput = z.infer<typeof paymentSchema>;

export const INVOICE_STATUSES = [
  "DRAFT",
  "SENT",
  "PAID",
  "OVERDUE",
  "VOID",
] as const;
