-- CreateEnum
CREATE TYPE "DocumentTemplateType" AS ENUM ('QUOTE', 'INVOICE', 'RECEIPT');

-- CreateTable
CREATE TABLE "DocumentTemplate" (
    "type" "DocumentTemplateType" NOT NULL,
    "logo" TEXT,
    "headerImage" TEXT,
    "headerText" TEXT,
    "footerImage" TEXT,
    "footerText" TEXT,
    "watermark" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentTemplate_pkey" PRIMARY KEY ("type")
);

