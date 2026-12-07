import { z } from "zod";

// data URIs run ~4/3 the binary size; this caps uploads around 500KB.
const MAX_IMAGE_DATA_URI_LENGTH = 700_000;

const imageDataUri = z
  .string()
  .refine((v) => v === "" || v.startsWith("data:image/"), "Must be an image file")
  .refine(
    (v) => v.length <= MAX_IMAGE_DATA_URI_LENGTH,
    "Image is too large (max 500KB)",
  )
  .optional()
  .or(z.literal(""));

export const documentTemplateSchema = z.object({
  type: z.enum(["QUOTE", "INVOICE", "RECEIPT"]),
  logo: imageDataUri,
  headerImage: imageDataUri,
  headerText: z.string().max(1000, "Header text is too long").optional(),
  footerImage: imageDataUri,
  footerText: z.string().max(1000, "Footer text is too long").optional(),
  watermark: imageDataUri,
});

export const companySettingsSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  logo: imageDataUri,
  watermark: imageDataUri,
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  taxId: z.string().optional(),
  bankDetails: z.string().optional(),
  quoteTerms: z.string().optional(),
  poTerms: z.string().optional(),
  invoiceTerms: z.string().optional(),
});

export type CompanySettingsInput = z.infer<typeof companySettingsSchema>;
