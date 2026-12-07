"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth, signOut } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import { runAction, UserError } from "@/lib/action-result";
import { newPasswordSchema } from "@/lib/validations/password";

function readNewPassword(formData: FormData) {
  const password = newPasswordSchema.parse(formData.get("password"));
  if (password !== formData.get("confirm")) throw new UserError("The two new passwords don't match");
  return password;
}

async function setPassword(userId: string, password: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(password, 10), passwordChangedAt: new Date() },
  });
}

/** Changes the signed-in user's password, then signs them out everywhere. */
export async function changeOwnPassword(formData: FormData) {
  return runAction(async () => {
    const session = await auth();
    if (!session) throw new UserError("Please sign in again");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
    const current = String(formData.get("current") ?? "");
    if (!(await bcrypt.compare(current, user.passwordHash))) {
      throw new UserError("Your current password is not correct");
    }
    const password = readNewPassword(formData);
    if (password === current) throw new UserError("Choose a password you aren't using now");

    await logActivity("Password changed", user.username);
    await setPassword(user.id, password);
    await signOut({ redirectTo: "/login" });
  });
}

/** Admin sets another user's password; that user is signed out. */
export async function resetUserPassword(userId: string, formData: FormData) {
  return runAction(async () => {
    const session = await auth();
    if (session?.user.role !== "ADMIN") throw new UserError("Not authorized");
    if (userId === session.user.id) throw new UserError("Use “Change password” for your own account");

    const password = readNewPassword(formData);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await setPassword(user.id, password);
    await logActivity("Password reset", user.username);
  });
}
