import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Pencil,
  Receipt,
  UserRound,
} from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { REVISABLE_STATUSES } from "@/lib/quote-revisions";
import { auth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { PrintButton } from "@/components/print-button";
import { QuoteStatusActions } from "@/components/quotes/quote-status-actions";
import { InfoTile } from "@/components/ui-kit";
import { QuoteProgress } from "@/components/quotes/quote-progress";
import { DuplicateQuoteButton } from "@/components/quotes/duplicate-quote-button";
import { ReviseQuoteButton } from "@/components/quotes/revise-quote-button";
import { RevisionHistory } from "@/components/quotes/revision-history";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { deleteQuote } from "@/lib/actions/quotes";

export default async function QuoteDetailPage({
  params,
}: PageProps<"/quotes/[id]">) {
  const { id } = await params;

  const [quote, settings, session] = await Promise.all([
    prisma.quote.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: true,
        lineItems: { orderBy: { sortOrder: "asc" } },
        purchaseOrders: true,
        invoices: true,
        revisedBy: { select: { id: true, quoteNumber: true } },
      },
    }),
    getDocumentSettings("QUOTE"),
    auth(),
  ]);

  if (!quote) notFound();

  const isAdmin = session?.user.role === "ADMIN";
  const hasDocs = quote.purchaseOrders.length + quote.invoices.length > 0;
  const superseded = quote.revisedBy;
  const canEdit = quote.status === "DRAFT" && !hasDocs && !superseded;
  const canRevise = REVISABLE_STATUSES.includes(quote.status) && !hasDocs && !superseded;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 print:hidden">
        <Link
          href="/quotes"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All quotes
        </Link>

        {superseded && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            This version has been replaced by{" "}
            <Link href={`/quotes/${superseded.id}`} className="font-semibold underline">
              {superseded.quoteNumber}
            </Link>
            . It is kept for reference and can&apos;t be changed.
          </p>
        )}

        <div className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">{quote.quoteNumber}</h1>
                <StatusBadge status={quote.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {quote.lineItems.length} line item{quote.lineItems.length === 1 ? "" : "s"} ·{" "}
                {quote.currency}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <Button
                  render={<Link href={`/quotes/${quote.id}/edit`} />}
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                >
                  <Pencil /> Edit
                </Button>
              )}
              <DuplicateQuoteButton quoteId={quote.id} />
              <PrintButton />
              {isAdmin && !superseded && (
                <DeleteDocumentDialog
                  label="quote"
                  documentNumber={quote.quoteNumber}
                  onDelete={deleteQuote.bind(null, quote.id)}
                />
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-5 lg:grid-cols-5">
            <InfoTile icon={Building2} label="Customer" value={quote.customer.name} />
            <InfoTile icon={UserRound} label="Prepared by" value={quote.createdBy.name ?? "—"} />
            <InfoTile icon={CalendarDays} label="Issued" value={formatDate(quote.issueDate)} />
            <InfoTile
              icon={CalendarClock}
              label="Valid until"
              value={quote.expiryDate ? formatDate(quote.expiryDate) : "No expiry"}
            />
            <InfoTile
              icon={Banknote}
              label="Total"
              value={formatCurrency(quote.total, quote.currency)}
            />
          </div>

          <div className="mt-5 border-t pt-5">
            <QuoteProgress status={quote.status} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {!superseded && (
              <QuoteStatusActions quoteId={quote.id} status={quote.status} locked={hasDocs} />
            )}
            {canRevise && <ReviseQuoteButton quoteId={quote.id} />}
            {quote.status === "ACCEPTED" && !superseded && (
              <Button
                render={<Link href={`/purchase-orders/new?quoteId=${quote.id}`} />}
                nativeButton={false}
                size="sm"
              >
                <ClipboardList /> Record purchase order
              </Button>
            )}
          </div>
        </div>
      </div>

      <RevisionHistory quoteId={quote.id} />

      <Card className="relative isolate mx-auto w-full max-w-4xl rounded-xl shadow-sm print:max-w-none print:border-0 print:shadow-none">
        <Watermark settings={settings} />
        <CardContent className="pt-6">
          <Letterhead settings={settings} />
        </CardContent>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-xl">Quote {quote.quoteNumber}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Issued {formatDate(quote.issueDate)}
              {quote.expiryDate && ` · Expires ${formatDate(quote.expiryDate)}`}
            </p>
          </div>
          <StatusBadge status={quote.status} />
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Quoted To
              </h3>
              <p className="font-medium">{quote.customer.name}</p>
              {quote.customer.contactName && <p>{quote.customer.contactName}</p>}
              {quote.customer.address && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {quote.customer.address}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Prepared By
              </h3>
              <p>{quote.createdBy.name}</p>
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
              {quote.lineItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right">{Number(item.quantity)}</TableCell>
                  <TableCell>{item.unit || "—"}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.unitPrice, quote.currency)}
                  </TableCell>
                  <TableCell className="text-right">{Number(item.taxRate)}%</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.lineTotal, quote.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="ml-auto flex w-full max-w-xs flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(quote.subtotal, quote.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>{formatCurrency(quote.taxTotal, quote.currency)}</span>
            </div>
            {Number(quote.discountAmount) > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Discount
                  {quote.discountType === "PERCENT" && ` (${Number(quote.discountValue)}%)`}
                </span>
                <span>-{formatCurrency(quote.discountAmount, quote.currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>{formatCurrency(quote.total, quote.currency)}</span>
            </div>
          </div>

          {(quote.notes || quote.remarks) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {quote.notes && (
                <div>
                  <h3 className="text-xs font-medium uppercase text-muted-foreground">
                    Notes
                  </h3>
                  <p className="whitespace-pre-line text-sm">{quote.notes}</p>
                </div>
              )}
              {quote.remarks && (
                <div>
                  <h3 className="text-xs font-medium uppercase text-muted-foreground">
                    Remarks
                  </h3>
                  <p className="whitespace-pre-line text-sm">{quote.remarks}</p>
                </div>
              )}
            </div>
          )}

          <DocumentTerms label="Terms & Conditions" terms={settings.quoteTerms} />
          <DocumentFooter settings={settings} />
        </CardContent>
      </Card>

      {(quote.purchaseOrders.length > 0 || quote.invoices.length > 0) && (
        <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2 print:hidden">
          {quote.purchaseOrders.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><ClipboardList className="size-4 text-chart-2" /> Purchase orders</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {quote.purchaseOrders.map((po) => (
                  <Link
                    key={po.id}
                    href={`/purchase-orders/${po.id}`}
                    className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-accent"
                  >
                    <span className="font-medium">{po.poNumber}</span>
                    <StatusBadge status={po.status} />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
          {quote.invoices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><Receipt className="size-4 text-chart-3" /> Invoices</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {quote.invoices.map((inv) => (
                  <Link
                    key={inv.id}
                    href={`/invoices/${inv.id}`}
                    className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-accent"
                  >
                    <span className="font-medium">{inv.invoiceNumber}</span>
                    <StatusBadge status={inv.status} />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
