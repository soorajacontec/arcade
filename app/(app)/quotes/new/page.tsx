import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getDocumentSettings } from "@/lib/settings";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { QuoteForm } from "@/components/quotes/quote-form";
import { peekNextDocumentNumber } from "@/lib/document-numbers";

export default async function NewQuotePage() {
  const [customers, suggestedQuoteNumber, settings] = await Promise.all([
    prisma.customer.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, contactName: true, address: true },
    }),
    peekNextDocumentNumber("QUOTE"),
    getDocumentSettings("QUOTE"),
  ]);

  if (customers.length === 0) {
    return (
      <div>
        <PageHeader title="New quote" />
        <div className="max-w-lg rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            You need at least one customer before creating a quote.
          </p>
          <Button render={<Link href="/customers/new" />} nativeButton={false} className="mt-4">
            Add a customer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="New quote" description="Draft a quotation for a customer." />
      <QuoteForm settings={settings} customers={customers} suggestedQuoteNumber={suggestedQuoteNumber} />
    </div>
  );
}
