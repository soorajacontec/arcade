/** Kinds of old documents the archive holds (values match the Prisma enum). */
export const ARCHIVE_TYPES = [
  { type: "QUOTE", label: "Quote" },
  { type: "INVOICE", label: "Invoice" },
  { type: "PURCHASE_ORDER", label: "Purchase order" },
  { type: "RECEIPT", label: "Receipt" },
  { type: "WORK_COMPLETION_CERTIFICATE", label: "Work completion certificate" },
] as const;

export type ArchiveTypeCode = (typeof ARCHIVE_TYPES)[number]["type"];

export const archiveLabel = (type: string) =>
  ARCHIVE_TYPES.find((t) => t.type === type)?.label ?? type;

export const MAX_ARCHIVE_FILE_BYTES = 5 * 1024 * 1024;
export const ARCHIVE_FILE_ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

/** Identifies a file by its leading bytes; the browser-supplied type is not trusted. */
export function detectFileType(bytes: Uint8Array) {
  const at = (offset: number, text: string) =>
    [...text].every((c, i) => bytes[offset + i] === c.charCodeAt(0));
  if (at(0, "%PDF-")) return "application/pdf";
  if (at(0, "\x89PNG")) return "image/png";
  if (at(0, "\xff\xd8\xff")) return "image/jpeg";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  return null;
}
