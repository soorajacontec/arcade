-- AlterTable
ALTER TABLE "InvoiceLineItem" ADD COLUMN     "unit" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "QuoteLineItem" ADD COLUMN     "unit" TEXT NOT NULL DEFAULT '';
