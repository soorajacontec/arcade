/** Pure date maths for the backup schedule, in the business's time zone. */
export const APP_TIME_ZONE = process.env.APP_TIME_ZONE || "Asia/Qatar";

export const DEFAULT_SCHEDULE = {
  frequency: "off",
  time: "02:00",
  weekday: 0,
  keep: 14,
  lastRunAt: null as Date | null,
  lastError: null as string | null,
};

type Timing = { frequency: string; time: string; weekday: number };

const DAY = 86_400_000;

/** How far the zone's clock is ahead of UTC at that instant. */
function zoneOffset(at: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(at)
      .map((p) => [p.type, Number(p.value)]),
  );
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wall - Math.floor(at.getTime() / 1000) * 1000;
}

/** Scheduled instants within a week either side of `now`, oldest first. */
function slots({ frequency, time, weekday }: Timing, now: Date, timeZone: string) {
  if (frequency !== "daily" && frequency !== "weekly") return [];
  const [hour, minute] = time.split(":").map(Number);
  const offset = zoneOffset(now, timeZone);
  const today = Math.floor((now.getTime() + offset) / DAY) * DAY;

  return Array.from({ length: 17 }, (_, i) => today + (i - 8) * DAY)
    .filter((day) => frequency === "daily" || new Date(day).getUTCDay() === weekday)
    .map((day) => new Date(day + hour * 3_600_000 + minute * 60_000 - offset));
}

export function nextRun(timing: Timing, now: Date, timeZone = APP_TIME_ZONE) {
  return slots(timing, now, timeZone).find((slot) => slot > now) ?? null;
}

/** True when a scheduled time has passed since the last run, including while switched off. */
export function isDue(
  schedule: Timing & { lastRunAt: Date | null },
  now: Date,
  timeZone = APP_TIME_ZONE,
) {
  const latest = slots(schedule, now, timeZone).filter((slot) => slot <= now).pop();
  return !!latest && (!schedule.lastRunAt || schedule.lastRunAt < latest);
}
