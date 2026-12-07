import { z } from "zod";
import { lineItemSchema, discountSchema } from "./line-item";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";

const currencyCodes = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

export const quoteSchema = z
  .object({
    quoteNumber: z.string().min(1, "Quotation number is required"),
    customerId: z.string().min(1, "Customer is required"),
    currency: z.enum(currencyCodes),
    issueDate: z.coerce.date(),
    expiryDate: z.coerce.date().optional(),
    notes: z.string().optional(),
    remarks: z.string().optional(),
    lineItems: z.array(lineItemSchema).min(1, "Add at least one line item"),
  })
  .extend(discountSchema.shape);

export type QuoteInput = z.infer<typeof quoteSchema>;

export const QUOTE_STATUSES = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
] as const;
