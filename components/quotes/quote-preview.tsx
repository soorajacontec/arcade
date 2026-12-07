import { Letterhead } from "@/components/documents/letterhead";
import { DocumentFooter } from "@/components/documents/document-footer";
import { DocumentTerms } from "@/components/documents/document-terms";
import { Watermark } from "@/components/documents/watermark";
import type { DocumentSettings } from "@/lib/settings";
import type { EditableLineItem } from "@/components/line-items-editor";
import {
  calculateLineTotal,
  type calculateTotals,
} from "@/lib/validations/line-item";
import { formatCurrency, formatDate } from "@/lib/format";

export type PreviewCustomer = {
  id: string;
  name: string;
  contactName?: string | null;
  address?: string | null;
};

/** Live, always-light rendering of the quote as the customer will receive it. */
export function QuotePreview({
  settings,
  quoteNumber,
  customer,
  currency,
  issueDate,
  expiryDate,
  items,
  totals,
  notes,
  remarks,
}: {
  settings: DocumentSettings;
  quoteNumber: string;
  customer?: PreviewCustomer;
  currency: string;
  issueDate: string;
  expiryDate: string;
  items: EditableLineItem[];
  totals: ReturnType<typeof calculateTotals>;
  notes: string;
  remarks: string;
}) {
  return (
    <div className="paper relative isolate flex flex-col gap-5 overflow-hidden rounded-sm bg-card p-6 text-sm shadow-lg">
      <Watermark settings={settings} />
      <Letterhead settings={settings} />
      <div>
        <p className="text-lg font-bold">Quote {quoteNumber}</p>
        <p className="text-xs text-muted-foreground">
          {issueDate && `Issued ${formatDate(issueDate)}`}
          {expiryDate && ` · Expires ${formatDate(expiryDate)}`}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium uppercase text-muted-foreground">Quoted to</p>
        <p className="font-medium">{customer?.name ?? "Select a customer"}</p>
        {customer?.contactName && <p>{customer.contactName}</p>}
        {customer?.address && (
          <p className="whitespace-pre-line text-muted-foreground">{customer.address}</p>
        )}
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-2 font-medium">Description</th>
            <th className="px-2 py-2 text-right font-medium">Qty</th>
            <th className="px-2 py-2 text-right font-medium">Price</th>
            <th className="px-2 py-2 text-right font-medium">Tax</th>
            <th className="py-2 pl-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y tabular-nums">
          {items.map((item, index) => {
            const line = {
              description: item.description,
              quantity: Number(item.quantity) || 0,
              unit: item.unit,
              unitPrice: Number(item.unitPrice) || 0,
              taxRate: Number(item.taxRate) || 0,
            };
            return (
              <tr key={index} className="align-top">
                <td className="break-words py-2 pr-2">{item.description || "—"}</td>
                <td className="whitespace-nowrap px-2 py-2 text-right">
                  {line.quantity} {line.unit}
                </td>
                <td className="px-2 py-2 text-right">{formatCurrency(line.unitPrice, currency)}</td>
                <td className="px-2 py-2 text-right">{line.taxRate}%</td>
                <td className="py-2 pl-2 text-right">
                  {formatCurrency(calculateLineTotal(line), currency)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <dl className="ml-auto flex w-56 flex-col gap-1 tabular-nums">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatCurrency(totals.subtotal, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Tax</dt>
          <dd>{formatCurrency(totals.taxTotal, currency)}</dd>
        </div>
        {totals.discountAmount > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Discount</dt>
            <dd>-{formatCurrency(totals.discountAmount, currency)}</dd>
          </div>
        )}
        <div className="flex justify-between text-base font-bold">
          <dt>Total</dt>
          <dd>{formatCurrency(totals.total, currency)}</dd>
        </div>
      </dl>
      {[
        ["Notes", notes],
        ["Remarks", remarks],
      ].map(
        ([label, text]) =>
          text && (
            <div key={label}>
              <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
              <p className="whitespace-pre-line">{text}</p>
            </div>
          ),
      )}
      <DocumentTerms label="Terms & Conditions" terms={settings.quoteTerms} />
      <DocumentFooter settings={settings} />
    </div>
  );
}
