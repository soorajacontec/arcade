import Link from "next/link";
import { Banknote, Building2, CalendarDays, FilePlus2, FileText, Hash, Receipt } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { StatusBadge } from "@/components/status-badge";
import { DocumentHeader } from "@/components/documents/document-header";
import { DocLink, InfoTile } from "@/components/ui-kit";
import { PrintButton } from "@/components/print-button";
import { PurchaseOrderStatusActions } from "@/components/purchase-orders/purchase-order-status-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/format";
import { getCompanySettings } from "@/lib/settings";
import { Letterhead } from "@/components/documents/letterhead";
import { DocumentTerms } from "@/components/documents/document-terms";
import { Watermark } from "@/components/documents/watermark";
import { DeleteDocumentDialog } from "@/components/documents/delete-document-dialog";
import { deletePurchaseOrder } from "@/lib/actions/purchase-orders";

export default async function PurchaseOrderDetailPage({
  params,
}: PageProps<"/purchase-orders/[id]">) {
  const { id } = await params;

  const [po, settings, session] = await Promise.all([
    prisma.purchaseOrder.findUnique({
      where: { id },
      include: { customer: true, quote: true, invoices: true },
    }),
    getCompanySettings(),
    auth(),
  ]);

  if (!po) notFound();

  const isAdmin = session?.user.role === "ADMIN";

  return (
    <div className="flex flex-col gap-6">
      <DocumentHeader
        backHref="/purchase-orders"
        backLabel="All purchase orders"
        number={po.poNumber}
        status={po.status}
        subtitle={`Customer PO ref ${po.customerPoReference}`}
        actions={
          <>
            <PrintButton />
            {isAdmin && (
              <DeleteDocumentDialog
                label="purchase order"
                documentNumber={po.poNumber}
                onDelete={deletePurchaseOrder.bind(null, po.id)}
              />
            )}
          </>
        }
        tiles={
          <>
            <InfoTile icon={Building2} label="Customer" value={po.customer.name} />
            <InfoTile icon={Hash} label="Customer PO ref" value={po.customerPoReference} />
            <InfoTile icon={CalendarDays} label="Received" value={formatDate(po.receivedDate)} />
            <InfoTile icon={Banknote} label="Order total" value={formatCurrency(po.total, po.currency)} />
          </>
        }
        footer={
          <>
            <PurchaseOrderStatusActions id={po.id} status={po.status} />
            {po.invoices.length === 0 && (
              <Button
                render={<Link href={`/invoices/new?purchaseOrderId=${po.id}`} />}
                nativeButton={false}
                size="sm"
              >
                <FilePlus2 /> Create invoice
              </Button>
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
            <CardTitle className="text-xl">{po.poNumber}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Customer PO Ref: {po.customerPoReference} · Received{" "}
              {formatDate(po.receivedDate)}
            </p>
          </div>
          <StatusBadge status={po.status} />
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Customer
              </h3>
              <p className="font-medium">{po.customer.name}</p>
              {po.customer.address && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {po.customer.address}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Against Quote
              </h3>
              <Link
                href={`/quotes/${po.quote.id}`}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <FileText className="size-3.5" /> {po.quote.quoteNumber}
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border p-4">
            <span className="text-sm text-muted-foreground">Order Total</span>
            <span className="text-lg font-semibold">{formatCurrency(po.total, po.currency)}</span>
          </div>

          {po.notes && (
            <div>
              <h3 className="text-xs font-medium uppercase text-muted-foreground">
                Notes
              </h3>
              <p className="whitespace-pre-line text-sm">{po.notes}</p>
            </div>
          )}

          <DocumentTerms label="Terms" terms={settings.poTerms} />
        </CardContent>
      </Card>

      {po.invoices.length > 0 && (
        <Card className="mx-auto w-full max-w-4xl rounded-xl print:hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="size-4 text-chart-3" /> Invoices
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {po.invoices.map((inv) => (
              <DocLink
                key={inv.id}
                href={`/invoices/${inv.id}`}
                icon={Receipt}
                tone="green"
                title={inv.invoiceNumber}
                trailing={<StatusBadge status={inv.status} />}
              />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
