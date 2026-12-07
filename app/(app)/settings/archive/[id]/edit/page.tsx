import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArchiveForm } from "@/components/archive/archive-form";

export default async function EditArchiveRecordPage({
  params,
}: PageProps<"/settings/archive/[id]/edit">) {
  const { id } = await params;

  const [record, customers] = await Promise.all([
    prisma.archiveRecord.findUnique({ where: { id } }),
    prisma.customer.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  if (!record) notFound();

  return (
    <ArchiveForm
      id={record.id}
      customers={customers.map((c) => c.name)}
      initial={{
        type: record.type,
        number: record.number,
        documentDate: record.documentDate.toISOString().slice(0, 10),
        customerName: record.customerName,
        amount: record.amount === null ? "" : String(Number(record.amount)),
        currency: record.currency,
        status: record.status ?? "",
        notes: record.notes ?? "",
        ocrText: record.ocrText ?? "",
        fileName: record.fileName,
      }}
    />
  );
}
