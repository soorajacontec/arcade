import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

/**
 * Records an entry for the admin Log. Pass `userName` when there is no session yet
 * (sign-in). Never throws: a logging problem must not undo or block the real action.
 */
export async function logActivity(action: string, details: string, userName?: string) {
  try {
    const name = userName ?? (await auth())?.user.username ?? "unknown";
    await prisma.activityLog.create({
      data: { userName: name.slice(0, 100), action, details: details.slice(0, 500) },
    });
  } catch (error) {
    console.error("Could not write the activity log", error);
  }
}
