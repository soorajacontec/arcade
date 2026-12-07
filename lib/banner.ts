/** Quick colour presets; every value can still be changed by hand. */
export const BANNER_TONES = [
  { value: "info", label: "Information", bgColor: "#2563eb", textColor: "#ffffff" },
  { value: "warning", label: "Warning", bgColor: "#fbbf24", textColor: "#18181b" },
  { value: "critical", label: "Urgent", bgColor: "#b91c1c", textColor: "#ffffff" },
] as const;

export const BANNER_FONTS = [
  { value: "sans", label: "Standard", family: "var(--font-geist-sans), sans-serif" },
  { value: "arial", label: "Arial", family: "Arial, Helvetica, sans-serif" },
  { value: "serif", label: "Serif", family: "Georgia, 'Times New Roman', serif" },
  { value: "mono", label: "Monospace", family: "var(--font-geist-mono), monospace" },
  { value: "arabic", label: "Arabic", family: "'Noto Naskh Arabic', 'Noto Sans Arabic', Tahoma, sans-serif" },
] as const;

export const BANNER_SIZE = { min: 12, max: 36 };
export const BANNER_SPEED = { min: 1, max: 10 };

export type BannerSettings = {
  message: string;
  tone: string;
  active: boolean;
  scroll: boolean;
  speed: number;
  font: string;
  size: number;
  textColor: string;
  bgColor: string;
};

export const DEFAULT_BANNER: BannerSettings = {
  message: "",
  tone: "info",
  active: false,
  scroll: false,
  speed: 4,
  font: "sans",
  size: 14,
  textColor: "#ffffff",
  bgColor: "#2563eb",
};
