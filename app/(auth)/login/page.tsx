import { Boxes, ClipboardList, FileText, Receipt } from "lucide-react";
import { LoginForm } from "./login-form";
import { SiteBanner } from "@/components/maintenance/site-banner";

const STEPS = [
  { icon: FileText, label: "Quote", text: "Send a priced quotation to your customer." },
  { icon: ClipboardList, label: "Purchase order", text: "Record their PO once the quote is accepted." },
  { icon: Receipt, label: "Invoice", text: "Bill against the PO and track payments." },
];

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const params = await searchParams;
  const callbackUrl =
    typeof params.callbackUrl === "string" ? params.callbackUrl : "/dashboard";

  return (
    <div className="flex min-h-screen flex-col">
    <SiteBanner />
    <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-10 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
            <Boxes className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Arcade</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            From quote to payment, in one place.
          </h2>
          <ul className="mt-8 flex flex-col gap-5">
            {STEPS.map(({ icon: Icon, label, text }) => (
              <li key={label} className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-sm text-primary-foreground/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-primary-foreground/60">Work-based transactions platform</p>
      </div>

      <div className="flex flex-col items-center justify-center gap-6 bg-muted/30 p-6">
        <div className="flex items-center gap-2.5 lg:hidden">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Boxes className="size-5" />
          </span>
          <span className="text-lg font-semibold">Arcade</span>
        </div>
        <LoginForm callbackUrl={callbackUrl} />
      </div>
    </div>
    </div>
  );
}
