import { z } from "zod";

export const purchaseOrderSchema = z.object({
  quoteId: z.string().min(1, "Quote is required"),
  customerPoReference: z.string().min(1, "Customer PO reference is required"),
  receivedDate: z.coerce.date(),
  notes: z.string().optional(),
});

export type PurchaseOrderInput = z.infer<typeof purchaseOrderSchema>;

export const PURCHASE_ORDER_STATUSES = [
  "RECEIVED",
  "CONFIRMED",
  "CANCELLED",
] as const;
