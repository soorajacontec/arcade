export async function register() {
  // Node-only code, so it is imported conditionally.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBackupScheduler } = await import("@/lib/backup-scheduler");
    startBackupScheduler();
  }
}
