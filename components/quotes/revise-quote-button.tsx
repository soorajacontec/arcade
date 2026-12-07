"use client";

import { useTransition } from "react";
import { FilePenLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reviseQuote } from "@/lib/actions/quotes";
import { isRedirectError } from "@/lib/is-redirect-error";

export function ReviseQuoteButton({ quoteId }: { quoteId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            const result = await reviseQuote(quoteId);
            if (result?.error) toast.error(result.error);
          } catch (err) {
            if (isRedirectError(err)) throw err;
            toast.error("Something went wrong. Please try again.");
          }
        })
      }
    >
      <FilePenLine /> Revise
    </Button>
  );
}
