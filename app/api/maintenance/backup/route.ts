import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import { BackupError, backupName, createBackup, readStoredBackup } from "@/lib/backup";

/** Downloads a fresh backup, or a stored copy with ?file=. Admins only. */
export async function GET(request: Request) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return new Response("Not authorized", { status: 403 });

  const stored = new URL(request.url).searchParams.get("file");
  let data: Buffer | null;
  try {
    data = stored ? await readStoredBackup(stored) : await createBackup();
  } catch (error) {
    console.error("Backup failed", error);
    const message = error instanceof BackupError ? error.message : "The backup failed.";
    return new Response(message, { status: 500 });
  }
  if (!data) return new Response("Not found", { status: 404 });

  const name = stored ?? backupName();
  await logActivity("Backup downloaded", name);

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
