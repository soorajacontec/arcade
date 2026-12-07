-- AlterTable
ALTER TABLE "Banner" ADD COLUMN     "bgColor" TEXT NOT NULL DEFAULT '#2563eb',
ADD COLUMN     "font" TEXT NOT NULL DEFAULT 'sans',
ADD COLUMN     "scroll" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "size" INTEGER NOT NULL DEFAULT 14,
ADD COLUMN     "speed" INTEGER NOT NULL DEFAULT 4,
ADD COLUMN     "textColor" TEXT NOT NULL DEFAULT '#ffffff';

-- CreateTable
CREATE TABLE "BackupSchedule" (
    "id" TEXT NOT NULL,
    "frequency" TEXT NOT NULL DEFAULT 'off',
    "time" TEXT NOT NULL DEFAULT '02:00',
    "weekday" INTEGER NOT NULL DEFAULT 0,
    "keep" INTEGER NOT NULL DEFAULT 14,
    "lastRunAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "BackupSchedule_pkey" PRIMARY KEY ("id")
);


-- Keep the colours of a banner saved before colours were adjustable.
UPDATE "Banner" SET "bgColor" = '#fbbf24', "textColor" = '#18181b' WHERE "tone" = 'warning';
UPDATE "Banner" SET "bgColor" = '#b91c1c' WHERE "tone" = 'critical';
