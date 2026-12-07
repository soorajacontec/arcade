import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import { storeScheduledBackup, verifyStoredBackup } from "@/lib/backup";
import { isDue } from "@/lib/backup-schedule";

let running = false;

async function tick() {
  if (running) return;
  running = true;
  try {
    const schedule = await prisma.backupSchedule.findUnique({ where: { id: "schedule" } });
    const now = new Date();
    if (!schedule || !isDue(schedule, now)) return;

    // Marked before starting, so a failure waits for the next slot instead of retrying every minute.
    await prisma.backupSchedule.update({ where: { id: schedule.id }, data: { lastRunAt: now } });
    try {
      const name = await storeScheduledBackup(schedule.keep);
      await logActivity("Scheduled backup made", name, "system");
      const check = await verifyStoredBackup(name);
      if (!check?.ok) throw new Error(`Verification failed: ${check?.detail ?? "file missing"}`);
      await prisma.backupSchedule.update({ where: { id: schedule.id }, data: { lastError: null } });
      await logActivity("Backup verified", `${name}: ${check.detail}`, "system");
    } catch (error) {
      console.error("Scheduled backup failed", error);
      const message = error instanceof Error ? error.message.split("\n")[0] : "Unknown error";
      await prisma.backupSchedule.update({
        where: { id: schedule.id },
        data: { lastError: message.slice(0, 300) },
      });
      await logActivity("Scheduled backup failed", message, "system");
    }
  } catch (error) {
    console.error("Backup scheduler", error);
  } finally {
    running = false;
  }
}

/** Checks once a minute. Runs inside the app server, so backups happen only while it is up. */
export function startBackupScheduler() {
  setInterval(tick, 60_000).unref();
}
