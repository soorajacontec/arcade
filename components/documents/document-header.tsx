import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";

/** Screen-only header card shared by PO and invoice detail pages. */
export function DocumentHeader({
  backHref,
  backLabel,
  number,
  status,
  subtitle,
  actions,
  tiles,
  footer,
}: {
  backHref: string;
  backLabel: string;
  number: string;
  status: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  tiles?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 print:hidden">
      <Link
        href={backHref}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>
      <div className="rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{number}</h1>
              <StatusBadge status={status} />
            </div>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
        {tiles && <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-5 lg:grid-cols-4">{tiles}</div>}
        {footer && <div className="mt-5 flex flex-wrap items-center gap-2">{footer}</div>}
      </div>
    </div>
  );
}
