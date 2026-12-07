"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { customerSchema } from "@/lib/validations/customer";

export type ActionState = { error?: string } | undefined;

export async function createCustomer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session) return { error: "Not authenticated" };

  const parsed = customerSchema.safeParse({
    name: formData.get("name"),
    contactName: formData.get("contactName") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const customer = await prisma.customer.create({ data: parsed.data });

  await logActivity("Customer added", customer.name);
  revalidatePath("/", "layout");
  redirect(`/customers/${customer.id}`);
}

export async function updateCustomer(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session) return { error: "Not authenticated" };

  const parsed = customerSchema.safeParse({
    name: formData.get("name"),
    contactName: formData.get("contactName") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.customer.update({ where: { id }, data: parsed.data });

  await logActivity("Customer edited", parsed.data.name);
  revalidatePath("/", "layout");
  revalidatePath(`/customers/${id}`);
  redirect(`/customers/${id}`);
}
