import { Letterhead } from "@/components/documents/letterhead";
import { DocumentFooter } from "@/components/documents/document-footer";
import { Watermark } from "@/components/documents/watermark";
import type { CompanySettings } from "@/lib/settings";
import type { TemplateLayout } from "@/lib/document-templates";
import { cn } from "@/lib/utils";

/** Form on the left, preview pinned on the right (stacked on narrow screens). */
export const EDITOR_GRID = "grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]";

/** Sample page showing the letterhead, watermark and footer as they are being edited. */
export function TemplatePreview({
  title,
  settings,
  children,
}: {
  title: string;
  settings: CompanySettings & TemplateLayout;
  /** Extra content printed after the sample body, such as terms. */
  children?: React.ReactNode;
}) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <p className="mb-2 text-xs text-muted-foreground">Live preview · not saved until you press Save</p>
      <div className="paper relative isolate flex min-h-[30rem] flex-col gap-5 overflow-hidden break-words rounded-sm bg-card p-6 shadow-lg">
        <Watermark settings={settings} />
        <Letterhead settings={settings} />
        <p className="text-lg font-bold">{title}</p>
        <div className="flex flex-1 flex-col gap-3" aria-hidden="true">
          {["w-1/2", "w-full", "w-full", "w-3/4"].map((width, i) => (
            <div key={i} className={cn("h-3 rounded bg-muted/70", width)} />
          ))}
        </div>
        {children}
        <DocumentFooter settings={settings} />
      </div>
    </aside>
  );
}
