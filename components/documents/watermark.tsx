import type { CompanySettings } from "@/lib/settings";

export function Watermark({ settings }: { settings: CompanySettings }) {
  if (!settings.watermark) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded data URI, not a static/remote asset
    <img
      src={settings.watermark}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 m-auto h-2/3 max-h-80 w-2/3 max-w-80 object-contain opacity-5 print:opacity-10"
    />
  );
}
