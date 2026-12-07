/*
  Warnings:

  - You are about to drop the column `logoUrl` on the `CompanySettings` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "CompanySettings" DROP COLUMN "logoUrl",
ADD COLUMN     "logo" TEXT,
ADD COLUMN     "watermark" TEXT;
