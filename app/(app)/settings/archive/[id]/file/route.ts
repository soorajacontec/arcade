import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/settings/archive/[id]/file">,
) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") return new Response("Not authorized", { status: 403 });

  const { id } = await params;
  const record = await prisma.archiveRecord.findUnique({ where: { id }, include: { file: true } });
  if (!record?.file) return new Response("Not found", { status: 404 });

  return new Response(record.file.data, {
    headers: {
      "Content-Type": record.file.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(record.fileName ?? "document")}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
