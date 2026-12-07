"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Building2, FileText, Loader2, Save } from "lucide-react";
import { Panel } from "@/components/ui-kit";
import { Separator } from "@/components/ui/separator";
import { ImageUploadField } from "@/components/settings/image-upload-field";
import { EDITOR_GRID, TemplatePreview } from "@/components/settings/template-preview";
import { DocumentTerms } from "@/components/documents/document-terms";
import { updateCompanySettings, type ActionState } from "@/lib/actions/settings";
import type { CompanySettings } from "@/lib/settings";

export function CompanySettingsForm({ settings }: { settings: CompanySettings }) {
  const [draft, setDraft] = useState<CompanySettings>(settings);
  const set = (field: string, value: string | null) =>
    setDraft((d) => ({ ...d, [field]: value }));

  // Toast from inside the action: the saved data remounts this form, so an effect would be lost.
  const [state, formAction, pending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await updateCompanySettings(prev, formData);
      if (result?.success) toast.success("Settings saved");
      return result;
    },
    undefined,
  );

  return (
    <div className={EDITOR_GRID}>
    <form
      action={formAction}
      className="flex min-w-0 flex-col gap-4"
      // Text fields bubble their input events here; images report through onValueChange.
      onInput={(e) => {
        const field = e.target as HTMLInputElement | HTMLTextAreaElement;
        if (field.name) set(field.name, field.value);
      }}
      // React resets the fields after a submit, so the preview follows them back.
      onReset={() => setDraft((d) => ({ ...settings, logo: d.logo, watermark: d.watermark }))}
    >
      <Panel
        icon={Building2}
        tone="blue"
        title="Company profile"
        description="The default letterhead. Quote, Invoice and Receipt tabs can override it."
        bodyClassName="flex flex-col gap-4"
      >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="companyName">Company name</Label>
              <Input
                id="companyName"
                name="companyName"
                defaultValue={settings.companyName}
                required
              />
            </div>
            <ImageUploadField
              name="logo"
              onValueChange={(v) => set("logo", v)}
              label="Logo"
              hint="Shown at the top of every document. Max 500KB."
              defaultValue={settings.logo}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={settings.email ?? ""}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={settings.phone ?? ""} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="taxId">Tax / VAT ID</Label>
              <Input id="taxId" name="taxId" defaultValue={settings.taxId ?? ""} />
            </div>
            <ImageUploadField
              name="watermark"
              onValueChange={(v) => set("watermark", v)}
              label="Watermark"
              hint="Faint background overlay on printed documents. Use a transparent PNG for best results. Max 500KB."
              defaultValue={settings.watermark}
              previewClassName="h-12 w-12 rounded-md border object-contain opacity-50"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              name="address"
              rows={2}
              defaultValue={settings.address ?? ""}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="bankDetails">Bank details</Label>
            <Textarea
              id="bankDetails"
              name="bankDetails"
              rows={3}
              placeholder="Bank name, account number, IBAN…"
              defaultValue={settings.bankDetails ?? ""}
            />
          </div>
      </Panel>

      <Panel
        icon={FileText}
        tone="violet"
        title="Terms"
        description="Terms printed at the bottom of each document. Leave blank to omit."
        bodyClassName="flex flex-col gap-4"
      >
          <div className="flex flex-col gap-2">
            <Label htmlFor="quoteTerms">Quote terms &amp; conditions</Label>
            <Textarea
              id="quoteTerms"
              name="quoteTerms"
              rows={3}
              placeholder="e.g. Prices valid for 30 days from the issue date."
              defaultValue={settings.quoteTerms ?? ""}
            />
          </div>
          <Separator />
          <div className="flex flex-col gap-2">
            <Label htmlFor="poTerms">Purchase order terms</Label>
            <Textarea
              id="poTerms"
              name="poTerms"
              rows={3}
              placeholder="e.g. Goods received are subject to inspection within 7 days."
              defaultValue={settings.poTerms ?? ""}
            />
          </div>
          <Separator />
          <div className="flex flex-col gap-2">
            <Label htmlFor="invoiceTerms">Invoice terms &amp; payment instructions</Label>
            <Textarea
              id="invoiceTerms"
              name="invoiceTerms"
              rows={3}
              placeholder="e.g. Payment due within 30 days. Late payments subject to 1.5% monthly interest."
              defaultValue={settings.invoiceTerms ?? ""}
            />
          </div>
      </Panel>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
    <TemplatePreview title="Document" settings={draft}>
      <DocumentTerms label="Quote terms" terms={draft.quoteTerms} />
      <DocumentTerms label="Purchase order terms" terms={draft.poTerms} />
      <DocumentTerms label="Invoice terms" terms={draft.invoiceTerms} bankDetails={draft.bankDetails} />
    </TemplatePreview>
    </div>
  );
}
