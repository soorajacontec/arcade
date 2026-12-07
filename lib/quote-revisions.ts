import type { Prisma } from "@/lib/generated/prisma/client";

/** The latest version of each quote. Superseded revisions stay readable but are not "live". */
export const CURRENT_QUOTE = { revisedBy: { is: null } } satisfies Prisma.QuoteWhereInput;

/** Statuses that can be revised. Drafts are simply edited instead. */
export const REVISABLE_STATUSES: string[] = ["SENT", "ACCEPTED", "REJECTED", "EXPIRED"];

/** QTE-2026-0001 → QTE-2026-0001-R1 → QTE-2026-0001-R2 */
export function revisionNumber(quoteNumber: string, revision: number) {
  const suffix = `-R${revision}`;
  const base =
    revision > 0 && quoteNumber.endsWith(suffix)
      ? quoteNumber.slice(0, -suffix.length)
      : quoteNumber;
  return `${base}-R${revision + 1}`;
}
