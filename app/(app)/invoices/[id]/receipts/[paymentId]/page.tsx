import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PrintButton } from "@/components/print-button";
import { Letterhead } from "@/components/documents/letterhead";
import { DocumentFooter } from "@/components/documents/document-footer";
import { Watermark } from "@/components/documents/watermark";
import { getDocumentSettings } from "@/lib/settings";
import { formatCurrency, formatDate } from "@/lib/format";

export default async function ReceiptPage({
  params,
}: PageProps<"/invoices/[id]/receipts/[paymentId]">) {
  const { id, paymentId } = await params;

  const [invoice, settings] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: { customer: true, payments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
    }),
    getDocumentSettings("RECEIPT"),
  ]);

  const index = invoice?.payments.findIndex((p) => p.id === paymentId) ?? -1;
  if (!invoice || index < 0) notFound();

  // Payments are never removed on their own, so their order gives a stable receipt number.
  const payment = invoice.payments[index];
  const receiptNumber = `${invoice.invoiceNumber}-RC${index + 1}`;
  const paidToDate = invoice.payments
    .slice(0, index + 1)
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const money = (value: Parameters<typeof formatCurrency>[0]) =>
    formatCurrency(value, invoice.currency);

  const details = [
    ["Payment date", formatDate(payment.paidDate)],
    ["Method", payment.method || "—"],
    ["Reference", payment.reference || "—"],
    ["Against invoice", invoice.invoiceNumber],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between print:hidden">
        <Link
          href={`/invoices/${invoice.id}`}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {invoice.invoiceNumber}
        </Link>
        <PrintButton />
      </div>

      <article className="relative isolate mx-auto flex w-full max-w-3xl flex-col gap-6 overflow-hidden rounded-xl border bg-card p-6 text-sm print:max-w-none print:border-0 sm:p-8">
        <Watermark settings={settings} />
        <Letterhead settings={settings} />
        <div>
          <h1 className="text-xl font-bold">Payment receipt</h1>
          <p className="text-muted-foreground">{receiptNumber}</p>
        </div>
        <div>
          <h2 className="text-xs font-medium uppercase text-muted-foreground">Received from</h2>
          <p className="font-medium">{invoice.customer.name}</p>
          {invoice.customer.address && (
            <p className="whitespace-pre-line text-muted-foreground">{invoice.customer.address}</p>
          )}
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">Amount received</p>
          <p className="text-3xl font-bold tabular-nums">{money(payment.amount)}</p>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium uppercase text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <dl className="ml-auto flex w-full max-w-xs flex-col gap-1 tabular-nums">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Invoice total</dt>
            <dd>{money(invoice.total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Paid to date</dt>
            <dd>{money(paidToDate)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Balance due</dt>
            <dd>{money(Number(invoice.total) - paidToDate)}</dd>
          </div>
        </dl>
        <DocumentFooter settings={settings} />
      </article>
    </div>
  );
}
