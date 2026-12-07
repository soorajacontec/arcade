"use client";

import { useTransition } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { duplicateQuote } from "@/lib/actions/quotes";
import { isRedirectError } from "@/lib/is-redirect-error";

export function DuplicateQuoteButton({ quoteId }: { quoteId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            const result = await duplicateQuote(quoteId);
            if (result?.error) toast.error(result.error);
          } catch (err) {
            if (isRedirectError(err)) throw err;
            toast.error("Something went wrong. Please try again.");
          }
        })
      }
    >
      <Copy /> Duplicate
    </Button>
  );
}
