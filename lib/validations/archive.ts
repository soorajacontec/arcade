import { z } from "zod";
import { ARCHIVE_TYPES, type ArchiveTypeCode } from "@/lib/archive";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";

const types = ARCHIVE_TYPES.map((t) => t.type) as [ArchiveTypeCode, ...ArchiveTypeCode[]];
const currencies = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

export const archiveSchema = z.object({
  type: z.enum(types, "Choose a document type"),
  number: z.string().trim().min(1, "Document number is required").max(100),
  documentDate: z.coerce.date("Enter the document date"),
  customerName: z.string().trim().min(1, "Customer is required").max(200),
  // Optional: work completion certificates often carry no value.
  amount: z
    .union([z.literal(""), z.coerce.number().min(0, "Amount can't be negative").max(999_999_999)])
    .transform((v) => (v === "" ? null : v)),
  currency: z.enum(currencies),
  status: z.string().trim().max(50),
  notes: z.string().trim().max(2000),
  ocrText: z.string().trim().max(20_000),
});
