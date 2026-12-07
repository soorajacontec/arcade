import type { TemplateLayout } from "@/lib/document-templates";

export function DocumentFooter({ settings }: { settings: TemplateLayout }) {
  const { footerImage, footerText } = settings;
  if (!footerImage && !footerText) return null;

  return (
    <div className="flex break-inside-avoid flex-col gap-2 border-t pt-4 text-center">
      {footerText && (
        <p className="whitespace-pre-line text-xs text-muted-foreground">{footerText}</p>
      )}
      {footerImage && (
        // eslint-disable-next-line @next/next/no-img-element -- uploaded data URI, not a static/remote asset
        <img src={footerImage} alt="" className="max-h-28 w-full object-contain" />
      )}
    </div>
  );
}
