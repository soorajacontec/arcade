// Used by the server installer: creates the first admin, or resets a forgotten password.
//   NEW_PASSWORD=… node prisma/set-password.mjs create
//   NEW_PASSWORD=… node prisma/set-password.mjs reset <username>
//   node prisma/set-password.mjs count
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const [mode, username = "admin"] = process.argv.slice(2);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

function fail(message) {
  console.error(message);
  process.exit(1);
}

const users = Number((await client.query('SELECT count(*) FROM "User"')).rows[0].count);

if (mode === "count") {
  console.log(users);
} else {
  const password = process.env.NEW_PASSWORD ?? "";
  // The same rules as lib/validations/password.ts.
  const common = ["admin123", "password", "password1", "12345678", "123456789", "qwerty123"];
  if (password.length < 8 || password.length > 72) fail("Use 8 to 72 characters.");
  if (common.includes(password.toLowerCase())) fail("That password is too easy to guess.");
  const hash = await bcrypt.hash(password, 10);
  // Prisma stores timestamps as UTC without a zone.
  const now = "(now() AT TIME ZONE 'utc')";

  if (mode === "create") {
    if (users > 0) fail("Users already exist; use reset instead.");
    await client.query(
      `INSERT INTO "User" (id, name, username, "passwordHash", role, "updatedAt")
       VALUES ($1, 'Admin', $2, $3, 'ADMIN', ${now})`,
      [`c${randomBytes(12).toString("hex")}`, username, hash],
    );
    console.log(`Created the admin account "${username}".`);
  } else if (mode === "reset") {
    const result = await client.query(
      `UPDATE "User" SET "passwordHash" = $1, "passwordChangedAt" = ${now}, "updatedAt" = ${now}
       WHERE username = $2`,
      [hash, username],
    );
    if (result.rowCount === 0) fail(`There is no user called "${username}".`);
    console.log(`Password changed for "${username}".`);
  } else {
    fail("Use: create | reset <username> | count");
  }
}

await client.end();
