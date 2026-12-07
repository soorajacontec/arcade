import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["DRAFT", "SENT", "ACCEPTED"] as const;
const LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
};

/** Horizontal lifecycle tracker. Rejected/expired replace the final "Accepted" step. */
export function QuoteProgress({ status }: { status: string }) {
  const terminalNegative = status === "REJECTED" || status === "EXPIRED";
  const steps = terminalNegative ? ["DRAFT", "SENT", status] : [...STEPS];
  const current = steps.indexOf(status);

  return (
    <ol className="flex items-center">
      {steps.map((step, i) => {
        const done = i < current || (i === current && step === "ACCEPTED");
        const active = i === current && !done;
        const negative = terminalNegative && i === current;
        return (
          <li key={step} className={cn("flex items-center", i < steps.length - 1 && "flex-1")}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border text-xs font-semibold",
                  done && "border-emerald-500 bg-emerald-500 text-white",
                  active && "border-primary bg-primary text-primary-foreground",
                  negative && "border-destructive bg-destructive text-white",
                  !done && !active && !negative && "text-muted-foreground",
                )}
              >
                {negative ? <X className="size-3.5" /> : done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-xs font-medium",
                  i > current ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {LABELS[step]}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span
                className={cn("mx-3 h-px flex-1", i < current ? "bg-emerald-500" : "bg-border")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
