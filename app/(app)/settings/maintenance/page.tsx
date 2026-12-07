import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui-kit";
import { BannerForm } from "@/components/maintenance/banner-form";
import { RestoreForm } from "@/components/maintenance/restore-form";
import { StoredBackups, VerifyFile } from "@/components/maintenance/verify-backups";
import { ScheduleForm } from "@/components/maintenance/schedule-form";
import { listStoredBackups } from "@/lib/backup";
import { DEFAULT_BANNER } from "@/lib/banner";
import { APP_TIME_ZONE, DEFAULT_SCHEDULE, nextRun } from "@/lib/backup-schedule";

export default async function MaintenancePage() {
  const [banner, copies, saved] = await Promise.all([
    prisma.banner.findUnique({ where: { id: "banner" } }),
    listStoredBackups(),
    prisma.backupSchedule.findUnique({ where: { id: "schedule" } }),
  ]);

  const schedule = saved ?? DEFAULT_SCHEDULE;
  const when = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: APP_TIME_ZONE,
  });
  const next = nextRun(schedule, new Date());

  return (
    <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Backup" description="Everything: documents, users, settings and archive files.">
          <Button
            nativeButton={false}
            render={<a href="/api/maintenance/backup" download />}
          >
            <Download /> Download backup
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Keep the file somewhere safe, away from this computer. It contains all your data.
          </p>
          <VerifyFile />
          {copies.length > 0 && <StoredBackups copies={copies} />}
        </Panel>
        <Panel title="Scheduled backup" description="The server backs itself up automatically.">
          {schedule.lastError && (
            <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              The last scheduled backup failed: {schedule.lastError}
            </p>
          )}
          <ScheduleForm
            initial={{
              frequency: schedule.frequency,
              time: schedule.time,
              weekday: schedule.weekday,
              keep: schedule.keep,
            }}
          />
          <p className="mt-3 text-xs text-muted-foreground">
            {next ? `Next backup: ${when.format(next)} (Qatar time).` : "Scheduled backup is off."}{" "}
            Copies stay on this computer, so download one now and then to keep elsewhere.
          </p>
        </Panel>
        <Panel title="Banner" description="A message shown at the top of every page and on sign-in.">
          <BannerForm initial={banner ?? DEFAULT_BANNER} />
        </Panel>
      </div>
      <Panel title="Restore">
        <RestoreForm />
      </Panel>
    </div>
  );
}
