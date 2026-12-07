"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveBackupSchedule } from "@/lib/actions/maintenance";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SELECT = "h-8 rounded-lg border border-input bg-card px-2";

export function ScheduleForm({
  initial,
}: {
  initial: { frequency: string; time: string; weekday: number; keep: number };
}) {
  const [frequency, setFrequency] = useState(initial.frequency);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await saveBackupSchedule(data);
      if (result.error) setError(result.error);
      else toast.success("Backup schedule saved");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-sm">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          How often
          <select
            name="frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            className={SELECT}
          >
            <option value="off">Off</option>
            <option value="daily">Every day</option>
            <option value="weekly">Every week</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Time
          <Input type="time" name="time" defaultValue={initial.time} required />
        </label>
        {/* Always submitted, shown only for weekly. */}
        <label className={frequency === "weekly" ? "flex flex-col gap-1" : "hidden"}>
          Day
          <select name="weekday" defaultValue={initial.weekday} className={SELECT}>
            {WEEKDAYS.map((day, i) => (
              <option key={day} value={i}>
                {day}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Copies to keep
          <Input type="number" name="keep" min={1} max={90} defaultValue={initial.keep} required />
        </label>
      </div>
      {error && <p className="text-destructive">{error}</p>}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save schedule
        </Button>
      </div>
    </form>
  );
}
