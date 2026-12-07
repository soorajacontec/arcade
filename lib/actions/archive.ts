"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import { auth } from "@/lib/auth";
import { Prisma } from "@/lib/generated/prisma/client";
import { archiveSchema } from "@/lib/validations/archive";
import { detectFileType, MAX_ARCHIVE_FILE_BYTES } from "@/lib/archive";
import { extractText, OcrUnavailableError } from "@/lib/ocr";
import { suggestFields, type Suggestions } from "@/lib/ocr-suggest";

// Errors are returned rather than thrown: production builds hide thrown messages.
type Result = { error: string };

async function requireAdmin() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Not authorized");
}

/** Reads the text of a scanned document and guesses the form fields from it. */
export async function readArchiveFile(
  formData: FormData,
): Promise<Result | { text: string; suggestions: Suggestions }> {
  await requireAdmin();

  const upload = formData.get("file");
  if (!(upload instanceof File) || upload.size === 0) return { error: "Choose a file first" };
  if (upload.size > MAX_ARCHIVE_FILE_BYTES) return { error: "The file is larger than 5MB" };
  const data = new Uint8Array(await upload.arrayBuffer());
  const mimeType = detectFileType(data);
  if (!mimeType) return { error: "Attach a PDF, PNG, JPG or WEBP file" };

  let text: string;
  try {
    text = await extractText(data, mimeType);
  } catch (error) {
    if (error instanceof OcrUnavailableError) {
      return { error: "Text reading isn't installed on this server. You can still type the details." };
    }
    console.error("OCR failed", error);
    return { error: "Couldn't read text from this file. You can still type the details." };
  }

  const customers = await prisma.customer.findMany({ select: { name: true } });
  return {
    text: text.slice(0, 20_000),
    suggestions: suggestFields(text, customers.map((c) => c.name)),
  };
}

/** Creates an archive record, or updates `id` when given. Redirects on success. */
export async function saveArchiveRecord(id: string | null, formData: FormData): Promise<Result> {
  await requireAdmin();

  const text = (name: string) => String(formData.get(name) ?? "");
  const parsed = archiveSchema.safeParse({
    type: text("type"),
    number: text("number"),
    documentDate: text("documentDate") || undefined,
    customerName: text("customerName"),
    amount: text("amount"),
    currency: text("currency"),
    status: text("status"),
    notes: text("notes"),
    ocrText: text("ocrText").slice(0, 20_000),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const upload = formData.get("file");
  let file: { mimeType: string; data: Uint8Array<ArrayBuffer> } | undefined;
  let fileName: string | undefined;
  if (upload instanceof File && upload.size > 0) {
    if (upload.size > MAX_ARCHIVE_FILE_BYTES) return { error: "The file is larger than 5MB" };
    const data = new Uint8Array(await upload.arrayBuffer());
    const mimeType = detectFileType(data);
    if (!mimeType) return { error: "Attach a PDF, PNG, JPG or WEBP file" };
    file = { mimeType, data };
    fileName = upload.name.slice(0, 200);
  }

  const data = {
    ...parsed.data,
    status: parsed.data.status || null,
    notes: parsed.data.notes || null,
    ocrText: parsed.data.ocrText || null,
  };

  try {
    if (id) {
      await prisma.archiveRecord.update({
        where: { id },
        data: {
          ...data,
          ...(file && { fileName, file: { upsert: { create: file, update: file } } }),
        },
      });
    } else {
      await prisma.archiveRecord.create({
        data: { ...data, fileName, ...(file && { file: { create: file } }) },
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: `That document number is already in the archive for this type.` };
    }
    throw error;
  }

  await logActivity(id ? "Archive record edited" : "Archive record added", `${data.type} ${data.number}`);
  revalidatePath("/settings/archive");
  redirect(`/settings/archive?type=${data.type}`);
}

export async function deleteArchiveRecord(id: string) {
  await requireAdmin();
  const record = await prisma.archiveRecord.delete({ where: { id } });
  await logActivity("Archive record deleted", `${record.type} ${record.number}`);
  revalidatePath("/settings/archive");
  redirect("/settings/archive");
}
