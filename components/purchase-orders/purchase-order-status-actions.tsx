"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updatePurchaseOrderStatus } from "@/lib/actions/purchase-orders";

const TRANSITIONS: Record<string, { label: string; status: string; variant?: "default" | "destructive" | "outline" }[]> = {
  RECEIVED: [
    { label: "Confirm", status: "CONFIRMED" },
    { label: "Cancel", status: "CANCELLED", variant: "destructive" },
  ],
  CONFIRMED: [],
  CANCELLED: [],
};

export function PurchaseOrderStatusActions({
  id,
  status,
}: {
  id: string;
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
                const result = await updatePurchaseOrderStatus(id, opt.status as never);
                if (result?.error) toast.error(result.error);
                else toast.success(`Purchase order ${opt.status.toLowerCase()}`);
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
