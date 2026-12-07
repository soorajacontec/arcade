import { logActivity } from "@/lib/activity-log";
import { BackupError, MAX_BACKUP_BYTES, verifyBackup, verifyStoredBackup } from "@/lib/backup";
import { maintenanceSession } from "@/lib/maintenance-request";

/** Test-restores a stored copy (`name`) or an uploaded file (`file`). Changes no data. */
export async function POST(request: Request) {
  const { response } = await maintenanceSession(request);
  if (response) return response;

  const form = await request.formData();
  const name = form.get("name");
  const file = form.get("file");

  try {
    let verification;
    if (typeof name === "string") {
      verification = await verifyStoredBackup(name);
    } else if (file instanceof File && file.size > 0 && file.size <= MAX_BACKUP_BYTES) {
      verification = await verifyBackup(new Uint8Array(await file.arrayBuffer()));
    } else {
      return Response.json({ error: "Choose a backup file (up to 200MB)" }, { status: 400 });
    }
    if (!verification) return Response.json({ error: "Backup not found" }, { status: 404 });

    const label = typeof name === "string" ? name : (file as File).name;
    await logActivity(
      verification.ok ? "Backup verified" : "Backup verification failed",
      `${label}: ${verification.detail}`,
    );
    return Response.json(verification);
  } catch (error) {
    console.error("Verification could not run", error);
    const message = error instanceof BackupError ? error.message : "The check could not be run.";
    return Response.json({ error: message }, { status: 500 });
  }
}
