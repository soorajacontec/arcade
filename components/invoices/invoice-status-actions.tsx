"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateInvoiceStatus } from "@/lib/actions/invoices";

const TRANSITIONS: Record<string, { label: string; status: string; variant?: "default" | "destructive" | "outline" }[]> = {
  DRAFT: [{ label: "Mark as Sent", status: "SENT" }],
  SENT: [
    { label: "Mark as Overdue", status: "OVERDUE", variant: "outline" },
    { label: "Void", status: "VOID", variant: "destructive" },
  ],
  OVERDUE: [{ label: "Void", status: "VOID", variant: "destructive" }],
  PAID: [],
  VOID: [],
};

export function InvoiceStatusActions({
  invoiceId,
  status,
}: {
  invoiceId: string;
  status: string;
}) {
  const [pending, startTransition] = useTransition();
  const options = TRANSITIONS[status] ?? [];

  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Button
          key={opt.status}
          size="sm"
          variant={opt.variant ?? "default"}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              try {
                const result = await updateInvoiceStatus(invoiceId, opt.status as never);
                if (result?.error) toast.error(result.error);
                else toast.success(`Invoice ${opt.status.toLowerCase()}`);
              } catch {
                toast.error("Something went wrong. Please try again.");
              }
            })
          }
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}
