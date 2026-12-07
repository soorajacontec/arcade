"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth, signOut } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import { bannerSchema, scheduleSchema } from "@/lib/validations/maintenance";

export type MaintenanceState = { error?: string; success?: boolean };

export async function saveBanner(formData: FormData): Promise<MaintenanceState> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return { error: "Not authorized" };

  const parsed = bannerSchema.safeParse({
    ...Object.fromEntries(formData),
    active: formData.get("active") === "on",
    scroll: formData.get("scroll") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const data = parsed.data;
  if (data.active && !data.message) return { error: "Write a message before showing the banner" };

  await prisma.banner.upsert({ where: { id: "banner" }, create: { id: "banner", ...data }, update: data });
  await logActivity(data.active ? "Banner shown" : "Banner hidden", data.message);

  revalidatePath("/", "layout");
  return { success: true };
}

export async function saveBackupSchedule(formData: FormData): Promise<MaintenanceState> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return { error: "Not authorized" };

  const parsed = scheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  // Counting from now means saving never triggers a backup for a time already past.
  const data = { ...parsed.data, lastRunAt: new Date(), lastError: null };
  await prisma.backupSchedule.upsert({
    where: { id: "schedule" },
    create: { id: "schedule", ...data },
    update: data,
  });
  const { frequency, time, keep } = parsed.data;
  await logActivity(
    "Backup schedule saved",
    frequency === "off" ? "Off" : `${frequency} at ${time}, keeping ${keep}`,
  );

  revalidatePath("/settings/maintenance");
  return { success: true };
}

/** After a restore the signed-in account may differ, so everyone signs in again. */
export async function signOutAfterRestore() {
  await signOut({ redirectTo: "/login" });
}
