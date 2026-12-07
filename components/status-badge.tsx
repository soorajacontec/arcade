import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  PencilLine,
  Send,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  ACCEPTED: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  CONFIRMED: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  RECEIVED: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  PAID: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  REJECTED: "bg-red-500/15 text-red-600 dark:text-red-400",
  CANCELLED: "bg-red-500/15 text-red-600 dark:text-red-400",
  VOID: "bg-red-500/15 text-red-600 dark:text-red-400",
  EXPIRED: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  OVERDUE: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
};

const STATUS_ICONS: Record<string, LucideIcon> = {
  DRAFT: PencilLine,
  SENT: Send,
  RECEIVED: Send,
  ACCEPTED: CheckCircle2,
  CONFIRMED: CheckCircle2,
  PAID: CheckCircle2,
  REJECTED: XCircle,
  CANCELLED: XCircle,
  VOID: Ban,
  EXPIRED: Clock,
  OVERDUE: AlertTriangle,
};

export function StatusBadge({ status }: { status: string }) {
  const Icon = STATUS_ICONS[status];
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent font-medium", STATUS_STYLES[status])}
    >
      {Icon && <Icon />}
      {status}
    </Badge>
  );
}
