-- Replace email-based login with username-based login.
ALTER TABLE "User" ADD COLUMN "username" TEXT;

-- Backfill existing rows from the local part of their email so the column can
-- be made NOT NULL / UNIQUE below without failing on existing data.
UPDATE "User" SET "username" = split_part("email", '@', 1) WHERE "username" IS NULL;

ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;
ALTER TABLE "User" DROP COLUMN "email";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
