import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CURRENT_QUOTE } from "@/lib/quote-revisions";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format";

export async function QuotesTable() {
  const quotes = await prisma.quote.findMany({
    where: CURRENT_QUOTE,
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Quote #</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Issue Date</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {quotes.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                No quotes yet.
              </TableCell>
            </TableRow>
          )}
          {quotes.map((q) => (
            <TableRow key={q.id}>
              <TableCell className="font-medium">
                <Link href={`/quotes/${q.id}`}>{q.quoteNumber}</Link>
              </TableCell>
              <TableCell>{q.customer.name}</TableCell>
              <TableCell>{formatDate(q.issueDate)}</TableCell>
              <TableCell className="text-right">{formatCurrency(q.total, q.currency)}</TableCell>
              <TableCell>
                <StatusBadge status={q.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
