import { logActivity } from "@/lib/activity-log";
import { BackupError, MAX_BACKUP_BYTES, restoreBackup } from "@/lib/backup";
import { maintenanceSession } from "@/lib/maintenance-request";

/**
 * A route handler rather than a server action: backups outgrow the action body limit,
 * and /api is outside the proxy, which would otherwise cap uploads at 10MB.
 */
export async function POST(request: Request) {
  const { session, response } = await maintenanceSession(request);
  if (response) return response;

  const form = await request.formData();
  const file = form.get("file");
  if (form.get("confirm") !== "RESTORE") {
    return Response.json({ error: "Type RESTORE to confirm" }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose a backup file" }, { status: 400 });
  }
  if (file.size > MAX_BACKUP_BYTES) {
    return Response.json({ error: "The file is larger than 200MB" }, { status: 400 });
  }

  const username = session.user.username;
  try {
    const safetyCopy = await restoreBackup(new Uint8Array(await file.arrayBuffer()));
    // Written after the restore, so it lands in the restored database.
    await logActivity("Database restored", `${file.name} (safety copy: ${safetyCopy})`, username);
    return Response.json({ safetyCopy });
  } catch (error) {
    console.error("Restore failed", error);
    const message =
      error instanceof BackupError ? error.message : "The restore failed. Nothing was changed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
