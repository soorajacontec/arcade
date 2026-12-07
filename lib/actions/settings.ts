"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { companySettingsSchema, documentTemplateSchema } from "@/lib/validations/settings";
import { TEMPLATE_IMAGE_FIELDS, TEMPLATE_TEXT_FIELDS } from "@/lib/document-templates";

export type ActionState = { error?: string; success?: boolean } | undefined;

export async function updateCompanySettings(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return { error: "Not authorized" };

  const parsed = companySettingsSchema.safeParse({
    companyName: formData.get("companyName"),
    logo: formData.get("logo") || undefined,
    watermark: formData.get("watermark") || undefined,
    address: formData.get("address") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    taxId: formData.get("taxId") || undefined,
    bankDetails: formData.get("bankDetails") || undefined,
    quoteTerms: formData.get("quoteTerms") || undefined,
    poTerms: formData.get("poTerms") || undefined,
    invoiceTerms: formData.get("invoiceTerms") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const data = {
    ...parsed.data,
    logo: parsed.data.logo || null,
    watermark: parsed.data.watermark || null,
    email: parsed.data.email || null,
  };

  const existing = await prisma.companySettings.findFirst();

  if (existing) {
    await prisma.companySettings.update({ where: { id: existing.id }, data });
  } else {
    await prisma.companySettings.create({ data });
  }

  await logActivity("Company settings saved", parsed.data.companyName);
  revalidatePath("/settings/templates");
  return { success: true };
}

export async function updateDocumentTemplate(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return { error: "Not authorized" };

  const fields = [...TEMPLATE_IMAGE_FIELDS, ...TEMPLATE_TEXT_FIELDS];
  const parsed = documentTemplateSchema.safeParse({
    type: formData.get("type"),
    ...Object.fromEntries(fields.map((f) => [f, formData.get(f) || undefined])),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { type } = parsed.data;
  // Blank fields are stored as null so they fall back to the company defaults.
  const data = Object.fromEntries(fields.map((f) => [f, parsed.data[f] || null]));

  await prisma.documentTemplate.upsert({
    where: { type },
    create: { type, ...data },
    update: data,
  });

  await logActivity("Document template saved", type);
  revalidatePath("/settings/templates");
  return { success: true };
}
