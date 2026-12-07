-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('QAR', 'AED', 'KWD', 'USD', 'GBP');

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "currency" "Currency" NOT NULL DEFAULT 'QAR';

-- AlterTable
ALTER TABLE "PurchaseOrder" ADD COLUMN     "currency" "Currency" NOT NULL DEFAULT 'QAR';

-- AlterTable
ALTER TABLE "Quote" ADD COLUMN     "currency" "Currency" NOT NULL DEFAULT 'QAR';
