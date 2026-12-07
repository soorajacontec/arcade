import type { CompanySettings } from "@/lib/settings";
import type { TemplateLayout } from "@/lib/document-templates";

export function Letterhead({ settings }: { settings: CompanySettings & TemplateLayout }) {
  const { headerImage, headerText } = settings;
  if (!settings.companyName && !settings.logo && !headerImage && !headerText) return null;

  const contactLine = [settings.phone, settings.email, settings.taxId && `Tax ID: ${settings.taxId}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-3 border-b pb-4">
      {headerImage ? (
        // A header image is a complete letterhead, so it replaces the logo and company block.
        // eslint-disable-next-line @next/next/no-img-element -- uploaded data URI, not a static/remote asset
        <img src={headerImage} alt={settings.companyName} className="max-h-40 w-full object-contain" />
      ) : (
        <div className="flex items-start gap-4">
          {settings.logo && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded data URI, not a static/remote asset
            <img
              src={settings.logo}
              alt={settings.companyName}
              className="h-16 max-w-48 shrink-0 object-contain"
            />
          )}
          <div>
            <p className="text-lg font-semibold">{settings.companyName}</p>
            {settings.address && (
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {settings.address}
              </p>
            )}
            {contactLine && <p className="text-sm text-muted-foreground">{contactLine}</p>}
          </div>
        </div>
      )}
      {headerText && <p className="whitespace-pre-line text-sm">{headerText}</p>}
    </div>
  );
}
