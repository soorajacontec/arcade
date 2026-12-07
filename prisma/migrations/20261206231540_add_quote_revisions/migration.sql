-- AlterTable
ALTER TABLE "Quote" ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "revisionOfId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Quote_revisionOfId_key" ON "Quote"("revisionOfId");

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_revisionOfId_fkey" FOREIGN KEY ("revisionOfId") REFERENCES "Quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

