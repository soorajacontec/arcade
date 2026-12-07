"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Check, RotateCcw, Send, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateQuoteStatus } from "@/lib/actions/quotes";

type Status = "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";

const TRANSITIONS: Record<
  string,
  {
    label: string;
    status: Status;
    icon: React.ComponentType;
    variant?: "default" | "destructive" | "outline" | "secondary";
  }[]
> = {
  DRAFT: [{ label: "Mark as sent", status: "SENT", icon: Send }],
  SENT: [
    { label: "Accepted", status: "ACCEPTED", icon: Check },
    { label: "Rejected", status: "REJECTED", icon: X, variant: "destructive" },
    { label: "Expired", status: "EXPIRED", icon: Clock, variant: "outline" },
    { label: "Back to draft", status: "DRAFT", icon: RotateCcw, variant: "outline" },
  ],
  REJECTED: [{ label: "Reopen as draft", status: "DRAFT", icon: RotateCcw, variant: "outline" }],
  EXPIRED: [{ label: "Reopen as draft", status: "DRAFT", icon: RotateCcw, variant: "outline" }],
};

export function QuoteStatusActions({
  quoteId,
  status,
  locked,
}: {
  quoteId: string;
  status: string;
  /** True when a PO/invoice exists, which blocks reopening to draft. */
  locked?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const options = (TRANSITIONS[status] ?? []).filter((o) => !(locked && o.status === "DRAFT"));

  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map(({ label, status: next, icon: Icon, variant }) => (
        <Button
          key={next}
          size="sm"
          variant={variant ?? "default"}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              try {
                const result = await updateQuoteStatus(quoteId, next);
                if (result?.error) toast.error(result.error);
                else toast.success(`Quote marked ${next.toLowerCase()}`);
              } catch {
                toast.error("Something went wrong. Please try again.");
              }
            })
          }
        >
          <Icon />
          {label}
        </Button>
      ))}
    </div>
  );
}
