import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { appendFile, mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), "backups");
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;
const KEEP_SAFETY_COPIES = 10;
const SAFETY_PREFIX = "arcade-before-restore";
const SCHEDULED_PREFIX = "arcade-scheduled";
const BACKUP_NAME = /^arcade-[\w-]+\.dump$/;

const VERIFY_SUFFIX = ".verify.json";

export type Verification = {
  ok: boolean;
  checkedAt: string;
  /** What was found when it passed, or why it failed. */
  detail: string;
};

/** A problem worth showing to the admin as it is. */
export class BackupError extends Error {}

/** Connection settings as environment variables, so the password never appears in `ps`. */
function pgEnv() {
  const url = new URL(process.env.DATABASE_URL!);
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: url.pathname.slice(1),
  };
}

async function pg(command: string, args: string[]) {
  try {
    const options = { env: pgEnv(), timeout: 10 * 60_000, maxBuffer: 20 * 1024 * 1024 };
    return (await run(command, args, options)).stdout;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new BackupError("The database tools aren't installed on this server.");
    }
    throw error;
  }
}

export const backupName = (prefix = "arcade") =>
  `${prefix}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.dump`;

async function dumpTo(file: string) {
  await pg("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", "--file", file]);
}

/** A fresh full backup of the database as bytes. */
export async function createBackup() {
  const dir = await mkdtemp(path.join(tmpdir(), "arcade-backup-"));
  try {
    const file = path.join(dir, "backup.dump");
    await dumpTo(file);
    return await readFile(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function readVerification(name: string): Promise<Verification | null> {
  try {
    return JSON.parse(await readFile(path.join(BACKUP_DIR, name + VERIFY_SUFFIX), "utf8"));
  } catch {
    return null;
  }
}

/** Copies kept on the server, newest first. */
export async function listStoredBackups() {
  const names = await readdir(BACKUP_DIR).catch(() => [] as string[]);
  const copies = await Promise.all(
    names
      .filter((n) => BACKUP_NAME.test(n))
      .map(async (name) => ({
        name,
        size: (await stat(path.join(BACKUP_DIR, name))).size,
        verification: await readVerification(name),
      })),
  );
  // By the timestamp in the name, so the two kinds interleave correctly.
  const stamp = (name: string) => name.match(/\d{4}-[\d-]+(?=\.dump$)/)?.[0] ?? "";
  return copies.sort((a, b) => stamp(b.name).localeCompare(stamp(a.name)));
}

export async function readStoredBackup(name: string) {
  // The pattern admits no slashes or dots beyond the extension, so no path traversal.
  if (!BACKUP_NAME.test(name)) return null;
  return readFile(path.join(BACKUP_DIR, name)).catch(() => null);
}

/** Dumps into BACKUP_DIR and deletes the oldest copies of the same kind. */
async function storeBackup(prefix: string, keep: number) {
  await mkdir(BACKUP_DIR, { recursive: true });
  const name = backupName(prefix);
  const file = path.join(BACKUP_DIR, name);
  // Written under another name first, so a half-finished dump is never listed.
  await dumpTo(`${file}.part`);
  await rename(`${file}.part`, file);
  const sameKind = (await listStoredBackups()).filter((b) => b.name.startsWith(`${prefix}-`));
  for (const old of sameKind.slice(keep)) {
    await rm(path.join(BACKUP_DIR, old.name), { force: true });
    await rm(path.join(BACKUP_DIR, old.name + VERIFY_SUFFIX), { force: true });
  }
  return name;
}

export const storeScheduledBackup = (keep: number) => storeBackup(SCHEDULED_PREFIX, keep);

/** SQL that brings a restored older backup up to this version of the app. */
async function missingMigrations(restoredRows: string) {
  const root = path.join(process.cwd(), "prisma", "migrations");
  const available = (await readdir(root, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const applied = available.filter((name) => restoredRows.includes(`\t${name}\t`));
  const inBackup = restoredRows.match(/\t\d{14}_\w+\t/g)?.length ?? 0;
  if (inBackup > applied.length) {
    throw new BackupError("This backup comes from a newer version of Arcade. Update the app first.");
  }

  let sql = "";
  for (const name of available.filter((n) => !applied.includes(n))) {
    const migration = await readFile(path.join(root, name, "migration.sql"), "utf8");
    const checksum = createHash("sha256").update(migration).digest("hex");
    sql += `\n${migration}\nINSERT INTO public."_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES ('${randomUUID()}', '${checksum}', now(), '${name}', 1);\n`;
  }
  return sql;
}

/**
 * Replaces the whole database with a backup. A safety copy is saved first, and the
 * replacement runs in one transaction, so a failure leaves the data as it was.
 */
export async function restoreBackup(data: Uint8Array) {
  const dir = await mkdtemp(path.join(tmpdir(), "arcade-restore-"));
  try {
    const dump = path.join(dir, "upload.dump");
    await writeFile(dump, data);

    const contents = await pg("pg_restore", ["--list", dump]).catch((error) => {
      if (error instanceof BackupError) throw error;
      throw new BackupError("That file isn't an Arcade backup.");
    });
    if (!/TABLE public User /.test(contents) || !/_prisma_migrations/.test(contents)) {
      throw new BackupError("That file isn't an Arcade backup.");
    }

    const rows = await pg("pg_restore", ["--data-only", "--table=_prisma_migrations", "-f", "-", dump]);
    const upgrade = await missingMigrations(rows);

    const script = path.join(dir, "restore.sql");
    await pg("pg_restore", ["--no-owner", "--no-privileges", "-f", script, dump]);
    const restored = await readFile(script, "utf8");
    await writeFile(script, "DROP SCHEMA public CASCADE;\nCREATE SCHEMA public;\n");
    await appendFile(script, restored);
    // pg_dump blanks the search path; the migrations expect the default again.
    await appendFile(script, `\nSET search_path TO public;\n${upgrade}`);

    const safetyCopy = await storeBackup(SAFETY_PREFIX, KEEP_SAFETY_COPIES);
    await pg("psql", ["--no-psqlrc", "--quiet", "--single-transaction", "--set", "ON_ERROR_STOP=1", "--file", script]);
    return safetyCopy;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const COUNTED = [
  ["User", "users"],
  ["Customer", "customers"],
  ["Quote", "quotes"],
  ["PurchaseOrder", "purchase orders"],
  ["Invoice", "invoices"],
  ["Payment", "payments"],
  ["ArchiveRecord", "archive records"],
] as const;

/**
 * Proves a backup can be restored by restoring it into a temporary database, counting
 * what arrived, and dropping that database. The live database is never touched.
 */
export async function verifyBackup(data: Uint8Array): Promise<Verification> {
  const dir = await mkdtemp(path.join(tmpdir(), "arcade-verify-"));
  // Always a fresh random name, so it can never be the live database.
  const scratch = `arcade_verify_${randomUUID().replaceAll("-", "")}`;
  const admin = ["--no-psqlrc", "--quiet", "--set", "ON_ERROR_STOP=1"];
  const result = (ok: boolean, detail: string) => ({ ok, detail, checkedAt: new Date().toISOString() });
  let created = false;
  try {
    const dump = path.join(dir, "check.dump");
    await writeFile(dump, data);
    const contents = await pg("pg_restore", ["--list", dump]).catch((error) => {
      if (error instanceof BackupError) throw error;
      return "";
    });
    if (!/TABLE public User /.test(contents) || !/_prisma_migrations/.test(contents)) {
      return result(false, "This is not a readable Arcade backup.");
    }

    await pg("psql", [...admin, "-c", `CREATE DATABASE ${scratch} TEMPLATE template0`]);
    created = true;
    try {
      await pg("pg_restore", ["--no-owner", "--no-privileges", "--exit-on-error", "--dbname", scratch, dump]);
    } catch (error) {
      console.error("Backup verification failed", error);
      return result(false, "The file is damaged: it could not be restored completely.");
    }

    const query = (sql: string) => pg("psql", [...admin, "--tuples-only", "--no-align", "--dbname", scratch, "-c", sql]);
    const found = [];
    for (const [table, label] of COUNTED) {
      // Older backups don't have every table.
      if ((await query(`SELECT to_regclass('public."${table}"') IS NOT NULL`)).trim() !== "t") continue;
      found.push(`${(await query(`SELECT count(*) FROM public."${table}"`)).trim()} ${label}`);
    }
    if (found[0]?.startsWith("0 ")) return result(false, "It restores, but contains no users.");
    return result(true, found.join(", "));
  } finally {
    if (created) {
      await pg("psql", [...admin, "-c", `DROP DATABASE IF EXISTS ${scratch} WITH (FORCE)`]).catch(
        (error) => console.error("Could not remove the verification database", error),
      );
    }
    await rm(dir, { recursive: true, force: true });
  }
}

/** Verifies a copy kept on the server and remembers the outcome beside it. */
export async function verifyStoredBackup(name: string) {
  const data = await readStoredBackup(name);
  if (!data) return null;
  const verification = await verifyBackup(data);
  await writeFile(path.join(BACKUP_DIR, name + VERIFY_SUFFIX), JSON.stringify(verification));
  return verification;
}
