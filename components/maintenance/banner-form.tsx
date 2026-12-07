"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BannerStrip } from "@/components/maintenance/banner-strip";
import { saveBanner } from "@/lib/actions/maintenance";
import {
  BANNER_FONTS,
  BANNER_SIZE,
  BANNER_SPEED,
  BANNER_TONES,
  type BannerSettings,
} from "@/lib/banner";

export function BannerForm({ initial }: { initial: BannerSettings }) {
  const [banner, setBanner] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<BannerSettings>) => setBanner((b) => ({ ...b, ...patch }));

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await saveBanner(data);
      if (result.error) setError(result.error);
      else toast.success("Banner saved");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-sm">
      <div className="flex flex-col gap-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          name="message"
          rows={2}
          maxLength={300}
          dir="auto"
          placeholder="e.g. Arcade will be unavailable on Friday from 6pm for maintenance."
          value={banner.message}
          onChange={(e) => set({ message: e.target.value })}
        />
      </div>

      <input type="hidden" name="tone" value={banner.tone} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">Style</span>
        {BANNER_TONES.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={banner.tone === t.value}
            onClick={() => set({ tone: t.value, bgColor: t.bgColor, textColor: t.textColor })}
            className="rounded-full border-2 border-transparent px-3 py-1 text-xs font-medium aria-pressed:border-foreground"
            style={{ backgroundColor: t.bgColor, color: t.textColor }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2">
          <input
            type="color"
            name="bgColor"
            value={banner.bgColor}
            onChange={(e) => set({ bgColor: e.target.value })}
            className="h-8 w-12 cursor-pointer rounded border bg-card"
          />
          Background
        </label>
        <label className="flex items-center gap-2">
          <input
            type="color"
            name="textColor"
            value={banner.textColor}
            onChange={(e) => set({ textColor: e.target.value })}
            className="h-8 w-12 cursor-pointer rounded border bg-card"
          />
          Text colour
        </label>
        <label className="flex flex-col gap-1">
          Font
          <select
            name="font"
            value={banner.font}
            onChange={(e) => set({ font: e.target.value })}
            className="h-8 rounded-lg border border-input bg-card px-2"
          >
            {BANNER_FONTS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Text size: {banner.size}px
          <input
            type="range"
            name="size"
            {...BANNER_SIZE}
            value={banner.size}
            onChange={(e) => set({ size: Number(e.target.value) })}
            className="h-8 accent-primary"
          />
        </label>
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            name="scroll"
            checked={banner.scroll}
            onChange={(e) => set({ scroll: e.target.checked })}
            className="size-4 accent-primary"
          />
          Scrolling text
        </label>
        <label className="flex flex-col gap-1">
          Scroll speed: {banner.speed} of {BANNER_SPEED.max}
          <input
            type="range"
            name="speed"
            {...BANNER_SPEED}
            value={banner.speed}
            onChange={(e) => set({ speed: Number(e.target.value) })}
            // Kept enabled when not scrolling, so the saved speed is still submitted.
            className={banner.scroll ? "h-8 accent-primary" : "h-8 opacity-40"}
          />
        </label>
      </div>

      {banner.message && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Preview</p>
          <div className="overflow-hidden rounded-lg">
            <BannerStrip {...banner} />
          </div>
        </div>
      )}

      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          name="active"
          checked={banner.active}
          onChange={(e) => set({ active: e.target.checked })}
          className="size-4 accent-primary"
        />
        Show to everyone
      </label>

      {error && <p className="text-destructive">{error}</p>}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save banner
        </Button>
      </div>
    </form>
  );
}
