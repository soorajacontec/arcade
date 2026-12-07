import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tone → tinted icon-tile classes, keyed to the theme's chart palette. */
export const TONES = {
  primary: "bg-primary/10 text-primary",
  blue: "bg-chart-1/10 text-chart-1",
  amber: "bg-chart-2/10 text-chart-2",
  green: "bg-chart-3/10 text-chart-3",
  violet: "bg-chart-4/10 text-chart-4",
  teal: "bg-chart-5/10 text-chart-5",
  muted: "bg-muted text-muted-foreground",
} as const;
export type Tone = keyof typeof TONES;

export function IconTile({
  icon: Icon,
  tone = "primary",
  className,
}: {
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", TONES[tone], className)}
    >
      <Icon className="size-4" />
    </span>
  );
}

/** Rounded section card with an icon header and optional right-hand action. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  icon?: LucideIcon;
  tone?: Tone;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-xl border bg-card", className)}>
      {title && (
        <div className="flex items-center gap-3 border-b px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold leading-none">{title}</h2>
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  icon,
  tone = "primary",
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  tone?: Tone;
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-4">
      <IconTile icon={icon} tone={tone} className="size-11 rounded-xl [&_svg]:size-5" />
      <div className="min-w-0">
        <div className="text-2xl font-semibold leading-none tabular-nums">{value}</div>
        <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
        {hint && <p className="text-[11px] text-muted-foreground/80">{hint}</p>}
      </div>
    </div>
  );
}

export function InfoTile({
  icon,
  label,
  value,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: Tone;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
      <IconTile icon={icon} tone={tone} className="bg-background shadow-xs" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="truncate text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

/** Clickable row linking to a related document. */
export function DocLink({
  href,
  icon,
  tone,
  title,
  subtitle,
  trailing,
}: {
  href: string;
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  subtitle?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/50"
    >
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" />
      </span>
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

/** Small uppercase label used on documents and detail sections. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={cn("text-[11px] font-medium uppercase tracking-wide text-muted-foreground", className)}>
      {children}
    </h3>
  );
}
