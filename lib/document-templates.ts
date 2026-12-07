/** Document types with their own print layout (values match the Prisma enum). */
export const TEMPLATE_TYPES = [
  { type: "QUOTE", slug: "quote", label: "Quote" },
  { type: "INVOICE", slug: "invoice", label: "Invoice" },
  { type: "RECEIPT", slug: "receipt", label: "Receipt" },
] as const;

export type TemplateType = (typeof TEMPLATE_TYPES)[number]["type"];

export const TEMPLATE_IMAGE_FIELDS = ["logo", "headerImage", "footerImage", "watermark"] as const;
export const TEMPLATE_TEXT_FIELDS = ["headerText", "footerText"] as const;

export type TemplateLayout = Partial<
  Record<
    (typeof TEMPLATE_IMAGE_FIELDS)[number] | (typeof TEMPLATE_TEXT_FIELDS)[number],
    string | null
  >
>;
