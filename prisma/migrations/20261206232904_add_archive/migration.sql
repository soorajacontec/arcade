-- CreateEnum
CREATE TYPE "ArchiveType" AS ENUM ('QUOTE', 'INVOICE', 'PURCHASE_ORDER', 'RECEIPT', 'WORK_COMPLETION_CERTIFICATE');

-- CreateTable
CREATE TABLE "ArchiveRecord" (
    "id" TEXT NOT NULL,
    "type" "ArchiveType" NOT NULL,
    "number" TEXT NOT NULL,
    "documentDate" TIMESTAMP(3) NOT NULL,
    "customerName" TEXT NOT NULL,
    "amount" DECIMAL(12,3),
    "currency" "Currency" NOT NULL DEFAULT 'QAR',
    "status" TEXT,
    "notes" TEXT,
    "fileName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArchiveRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchiveFile" (
    "recordId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "ArchiveFile_pkey" PRIMARY KEY ("recordId")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArchiveRecord_type_number_key" ON "ArchiveRecord"("type", "number");

-- AddForeignKey
ALTER TABLE "ArchiveFile" ADD CONSTRAINT "ArchiveFile_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "ArchiveRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

