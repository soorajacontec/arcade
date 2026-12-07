"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { userSchema } from "@/lib/validations/user";

export type ActionState = { error?: string } | undefined;

export async function createUser(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return { error: "Not authorized" };

  const parsed = userSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.user.findUnique({
    where: { username: parsed.data.username },
  });
  if (existing) return { error: "A user with that username already exists" };

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  await prisma.user.create({
    data: {
      name: parsed.data.name,
      username: parsed.data.username,
      role: parsed.data.role,
      passwordHash,
    },
  });

  await logActivity("User added", `${parsed.data.username} (${parsed.data.role})`);
  revalidatePath("/settings/users");
  return undefined;
}
