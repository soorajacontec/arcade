import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type Tx = Prisma.TransactionClient;

const PREFIXES = {
  QUOTE: "QTE",
  PURCHASE_ORDER: "PO",
  INVOICE: "INV",
} as const;

type DocumentType = keyof typeof PREFIXES;

/**
 * Allocates the next sequential number for a document type, scoped per year
 * (e.g. QTE-2026-0001). Must be called inside the same transaction that
 * creates the document, so the counter increment and insert commit together.
 */
export async function nextDocumentNumber(
  tx: Tx,
  type: DocumentType,
): Promise<string> {
  const year = new Date().getFullYear();
  const sequenceId = `${type}-${year}`;

  const sequence = await tx.documentSequence.upsert({
    where: { id: sequenceId },
    update: { lastNo: { increment: 1 } },
    create: { id: sequenceId, lastNo: 1 },
  });

  const padded = String(sequence.lastNo).padStart(4, "0");
  return `${PREFIXES[type]}-${year}-${padded}`;
}

/**
 * Read-only preview of the number a new document would get, without
 * incrementing the counter. Purely for pre-filling a form field — the
 * actual number used at creation time is whatever the form submits.
 */
export async function peekNextDocumentNumber(type: DocumentType): Promise<string> {
  const year = new Date().getFullYear();
  const sequenceId = `${type}-${year}`;

  const sequence = await prisma.documentSequence.findUnique({
    where: { id: sequenceId },
  });

  const padded = String((sequence?.lastNo ?? 0) + 1).padStart(4, "0");
  return `${PREFIXES[type]}-${year}-${padded}`;
}
