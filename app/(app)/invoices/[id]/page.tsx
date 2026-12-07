import Link from "next/link";
import { Banknote, Building2, CalendarClock, Wallet, CreditCard } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { DocumentHeader } from "@/components/documents/document-header";
import { InfoTile } from "@/components/ui-kit";
import { PrintButton } from "@/components/print-button";
import { InvoiceStatusActions } from "@/components/invoices/invoice-status-actions";
import { RecordPaymentDialog } from "@/components/invoices/record-payment-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format";
import { getDocumentSettings } from "@/lib/settings";
import { Letterhead } from "@/components/documents/letterhead";
import { DocumentTerms } from "@/components/documents/document-terms";
import { DocumentFooter } from "@/components/documents/document-footer";
import { Watermark } from "@/components/documents/watermark";
import { DeleteDocumentDialog } from "@/components/documents/delete-document-dialog";
import { deleteInvoice } from "@/lib/actions/invoices";

export default async function InvoiceDetailPage({
  params,
}: PageProps<"/invoices/[id]">) {
  const { id } = await params;

  const [invoice, settings, session] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: true,
        quote: true,
        purchaseOrder: true,
        lineItems: { orderBy: { sortOrder: "asc" } },
        payments: { orderBy: { paidDate: "desc" } },
      },
    }),
    getDocumentSettings("INVOICE"),
    auth(),
  ]);

  if (!invoice) notFound();

  const isAdmin = session?.user.role === "ADMIN";
  const balanceDue = Number(invoice.total) - Number(invoice.amountPaid);

  return (
    <div className="flex flex-col gap-6">
      <DocumentHeader
        backHref="/invoices"
        backLabel="All invoices"
        number={invoice.invoiceNumber}
        status={invoice.status}
        subtitle={[
          invoice.quote && `Quote ${invoice.quote.quoteNumber}`,
          invoice.purchaseOrder && `PO ${invoice.purchaseOrder.poNumber}`,
        ]
          .filter(Boolean)
          .join(" · ") || "Invoice"}
        actions={
          <>
            <PrintButton />
            {isAdmin && (
              <DeleteDocumentDialog
                label="invoice"
                documentNumber={invoice.invoiceNumber}
                onDelete={deleteInvoice.bind(null, invoice.id)}
              />
            )}
          </>
        }
        tiles={
          <>
            <InfoTile icon={Building2} label="Customer" value={invoice.customer.name} />
            <InfoTile
              icon={CalendarClock}
              label="Due"
              value={invoice.dueDate ? formatDate(invoice.dueDate) : "On receipt"}
            />
            <InfoTile icon={Banknote} label="Total" value={formatCurrency(invoice.total, invoice.currency)} />
            <InfoTile
              icon={Wallet}
              label="Balance due"
              tone={balanceDue > 0 ? "amber" : "green"}
              value={formatCurrency(balanceDue, invoice.currency)}
            />
          </>
        }
        footer={
          <>
            <InvoiceStatusActions invoiceId={invoice.id} status={invoice.status} />
            {invoice.status !== "VOID" && balanceDue > 0 && (
              <RecordPaymentDialog
                invoiceId={invoice.id}
                balanceDue={balanceDue}
                currency={invoice.currency}
              />
            )}
          </>
        }
      />

      <Card className="relative isolate mx-auto w-full max-w-4xl rounded-xl shadow-sm print:max-w-none print:border-0 print:shadow-none">
        <Watermark settings={settings} />
        <CardContent className="pt-6">
          <Letterhead settings={settings} />
        </CardContent>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-xl">Invoice {invoice.invoiceNumber}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Issued {formatDate(invoice.issueDate)}
              {invoice.dueDate && ` · Due ${formatDate(invoice.dueDate)}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {invoice.quote && (
                <>
                  Quote{" "}
                  <Link href={`/quotes/${invoice.quote.id}`} className="underline underline-offset-2">
                    {invoice.quote.quoteNumber}
                  </Link>
                  {invoice.purchaseOrder && " · "}
                </>
              )}
              {invoice.purchaseOrder && (
                <>
                  PO{" "}
                  <Link
                    href={`/purchase-orders/${invoice.purchaseOrder.id}`}
                    className="underline underline-offset-2"
                  >
                    {invoice.purchaseOrder.poNumber}
                  </Link>
                </>
              )}
            </p>
          </div>
          <StatusBadge status={invoice.status} />
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Bill To
              </h3>
              <p className="font-medium">{invoice.customer.name}</p>
              {invoice.customer.address && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {invoice.customer.address}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Prepared By
              </h3>
              <p>{invoice.createdBy.name}</p>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Tax %</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.lineItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right">{Number(item.quantity)}</TableCell>
                  <TableCell>{item.unit || "—"}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.unitPrice, invoice.currency)}
                  </TableCell>
                  <TableCell className="text-right">{Number(item.taxRate)}%</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.lineTotal, invoice.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="ml-auto flex w-full max-w-xs flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(invoice.subtotal, invoice.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>{formatCurrency(invoice.taxTotal, invoice.currency)}</span>
            </div>
            {Number(invoice.discountAmount) > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Discount
                  {invoice.discountType === "PERCENT" && ` (${Number(invoice.discountValue)}%)`}
                </span>
                <span>-{formatCurrency(invoice.discountAmount, invoice.currency)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatCurrency(invoice.total, invoice.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid</span>
              <span>{formatCurrency(invoice.amountPaid, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <span>Balance Due</span>
              <span>{formatCurrency(balanceDue, invoice.currency)}</span>
            </div>
          </div>

          {invoice.notes && (
            <div>
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Notes
              </h3>
              <p className="whitespace-pre-line text-sm">{invoice.notes}</p>
            </div>
          )}

          <DocumentTerms
            label="Terms & Payment Instructions"
            terms={settings.invoiceTerms}
            bankDetails={settings.bankDetails}
          />
          <DocumentFooter settings={settings} />
        </CardContent>
      </Card>

      {invoice.payments.length > 0 && (
        <Card className="mx-auto w-full max-w-4xl rounded-xl print:hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><CreditCard className="size-4 text-chart-3" /> Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDate(p.paidDate)}</TableCell>
                    <TableCell>{p.method ?? "—"}</TableCell>
                    <TableCell>{p.reference ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(p.amount, invoice.currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/invoices/${invoice.id}/receipts/${p.id}`}
                        className="font-medium text-highlight underline underline-offset-2"
                      >
                        View
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
