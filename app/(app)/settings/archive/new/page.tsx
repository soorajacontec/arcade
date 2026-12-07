import { prisma } from "@/lib/prisma";
import { ArchiveForm } from "@/components/archive/archive-form";

export default async function NewArchiveRecordPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    select: { name: true },
  });

  return <ArchiveForm customers={customers.map((c) => c.name)} />;
}
