"use client";

import { useEffect, useRef } from "react";
import { Info, TriangleAlert } from "lucide-react";
import { BANNER_FONTS, type BannerSettings } from "@/lib/banner";
import { cn } from "@/lib/utils";

/** Pixels per second for each step of the speed slider. */
const PIXELS_PER_STEP = 25;

export function BannerStrip({
  message,
  tone,
  scroll,
  speed,
  font,
  size,
  textColor,
  bgColor,
}: Omit<BannerSettings, "active">) {
  const track = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const Icon = tone === "info" ? Info : TriangleAlert;
  const family = (BANNER_FONTS.find((f) => f.value === font) ?? BANNER_FONTS[0]).family;

  // The duration depends on the distance, so the chosen speed looks the same on any screen.
  useEffect(() => {
    const box = track.current;
    const line = text.current;
    if (!scroll || !box || !line) return;
    const apply = () => {
      const distance = box.clientWidth + line.offsetWidth;
      line.style.setProperty("--banner-from", `${box.clientWidth}px`);
      line.style.animationDuration = `${distance / (speed * PIXELS_PER_STEP)}s`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(box);
    observer.observe(line);
    return () => observer.disconnect();
  }, [scroll, speed, message, size, font]);

  return (
    <div
      role="status"
      className="flex items-center gap-2 px-4 py-2 font-medium print:hidden"
      style={{ backgroundColor: bgColor, color: textColor, fontFamily: family, fontSize: size }}
    >
      <Icon className="size-[1.15em] shrink-0" />
      <div ref={track} className="min-w-0 flex-1 overflow-hidden">
        <span
          ref={text}
          dir="auto"
          className={cn(
            "block leading-snug",
            scroll
              ? // Hover pauses it; people who turn motion off get still, wrapped text.
                "w-max whitespace-nowrap animate-[banner-scroll_20s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:whitespace-normal"
              : "break-words text-center",
          )}
        >
          {message}
        </span>
      </div>
    </div>
  );
}
