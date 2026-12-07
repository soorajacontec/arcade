-- Widen money columns from Decimal(12,2) to Decimal(12,3) so 3-decimal
-- currencies (e.g. KWD) aren't silently truncated. Safe widening, no data loss.
ALTER TABLE "Quote" ALTER COLUMN "subtotal" TYPE DECIMAL(12,3);
ALTER TABLE "Quote" ALTER COLUMN "taxTotal" TYPE DECIMAL(12,3);
ALTER TABLE "Quote" ALTER COLUMN "total" TYPE DECIMAL(12,3);

ALTER TABLE "QuoteLineItem" ALTER COLUMN "unitPrice" TYPE DECIMAL(12,3);
ALTER TABLE "QuoteLineItem" ALTER COLUMN "lineTotal" TYPE DECIMAL(12,3);

ALTER TABLE "PurchaseOrder" ALTER COLUMN "total" TYPE DECIMAL(12,3);

ALTER TABLE "Invoice" ALTER COLUMN "subtotal" TYPE DECIMAL(12,3);
ALTER TABLE "Invoice" ALTER COLUMN "taxTotal" TYPE DECIMAL(12,3);
ALTER TABLE "Invoice" ALTER COLUMN "total" TYPE DECIMAL(12,3);
ALTER TABLE "Invoice" ALTER COLUMN "amountPaid" TYPE DECIMAL(12,3);

ALTER TABLE "InvoiceLineItem" ALTER COLUMN "unitPrice" TYPE DECIMAL(12,3);
ALTER TABLE "InvoiceLineItem" ALTER COLUMN "lineTotal" TYPE DECIMAL(12,3);

ALTER TABLE "Payment" ALTER COLUMN "amount" TYPE DECIMAL(12,3);
