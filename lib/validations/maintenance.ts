import { z } from "zod";
import { BANNER_FONTS, BANNER_SIZE, BANNER_SPEED, BANNER_TONES } from "@/lib/banner";

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid colour");
const values = <T extends string>(list: readonly { value: T }[]) =>
  list.map((i) => i.value) as [T, ...T[]];

export const bannerSchema = z.object({
  message: z.string().trim().max(300, "Keep the message under 300 characters"),
  tone: z.enum(values(BANNER_TONES)),
  font: z.enum(values(BANNER_FONTS)),
  size: z.coerce.number().int().min(BANNER_SIZE.min).max(BANNER_SIZE.max),
  speed: z.coerce.number().int().min(BANNER_SPEED.min).max(BANNER_SPEED.max),
  textColor: color,
  bgColor: color,
  active: z.boolean(),
  scroll: z.boolean(),
});

export const scheduleSchema = z.object({
  frequency: z.enum(["off", "daily", "weekly"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time"),
  weekday: z.coerce.number().int().min(0).max(6),
  keep: z.coerce.number().int().min(1, "Keep at least 1").max(90, "Keep at most 90"),
});
