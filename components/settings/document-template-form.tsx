"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/ui-kit";
import { ImageUploadField } from "@/components/settings/image-upload-field";
import { EDITOR_GRID, TemplatePreview } from "@/components/settings/template-preview";
import { DocumentTerms } from "@/components/documents/document-terms";
import type { CompanySettings } from "@/lib/settings";
import { updateDocumentTemplate, type ActionState } from "@/lib/actions/settings";
import type { TemplateLayout, TemplateType } from "@/lib/document-templates";

const WIDE_PREVIEW = "h-14 max-w-60 rounded-md border bg-white object-contain";

export function DocumentTemplateForm({
  type,
  label,
  template,
  company,
}: {
  type: TemplateType;
  label: string;
  template: TemplateLayout;
  company: CompanySettings;
}) {
  const [draft, setDraft] = useState<TemplateLayout>(template);
  const set = (field: keyof TemplateLayout) => (value: string | null) =>
    setDraft((d) => ({ ...d, [field]: value }));
  const terms = { QUOTE: company.quoteTerms, INVOICE: company.invoiceTerms, RECEIPT: null }[type];

  // Toast from inside the action: the saved data remounts this form, so an effect would be lost.
  const [state, formAction, pending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await updateDocumentTemplate(prev, formData);
      if (result?.success) toast.success(`${label} template saved`);
      return result;
    },
    undefined,
  );

  return (
    <div className={EDITOR_GRID}>
    <form
      action={formAction}
      className="flex min-w-0 flex-col gap-4"
      // React resets the fields after a submit, so the preview follows them back.
      onReset={() =>
        setDraft((d) => ({ ...d, headerText: template.headerText, footerText: template.footerText }))
      }
    >
      <input type="hidden" name="type" value={type} />
      <Panel title="Logo & watermark" bodyClassName="grid gap-4 sm:grid-cols-2">
        <ImageUploadField
          name="logo"
          onValueChange={set("logo")}
          label="Logo"
          hint="Leave empty to use the company logo. Max 500KB."
          defaultValue={template.logo}
        />
        <ImageUploadField
          name="watermark"
          onValueChange={set("watermark")}
          label="Watermark"
          hint="Faint background image. Leave empty to use the company watermark. Max 500KB."
          defaultValue={template.watermark}
        />
      </Panel>
      <Panel title="Header" bodyClassName="flex flex-col gap-4">
        <ImageUploadField
          name="headerImage"
          onValueChange={set("headerImage")}
          label="Header image"
          hint="A full-width letterhead. When set, it replaces the logo and company details. Max 500KB."
          defaultValue={template.headerImage}
          previewClassName={WIDE_PREVIEW}
        />
        <div className="flex flex-col gap-2">
          <Label htmlFor="headerText">Header text</Label>
          <Textarea
            id="headerText"
            name="headerText"
            rows={2}
            maxLength={1000}
            defaultValue={template.headerText ?? ""}
            onChange={(e) => set("headerText")(e.target.value)}
          />
        </div>
      </Panel>
      <Panel title="Footer" bodyClassName="flex flex-col gap-4">
        <ImageUploadField
          name="footerImage"
          onValueChange={set("footerImage")}
          label="Footer image"
          hint="Full-width strip at the end of the document. Max 500KB."
          defaultValue={template.footerImage}
          previewClassName={WIDE_PREVIEW}
        />
        <div className="flex flex-col gap-2">
          <Label htmlFor="footerText">Footer text</Label>
          <Textarea
            id="footerText"
            name="footerText"
            rows={2}
            maxLength={1000}
            placeholder="e.g. Thank you for your business."
            defaultValue={template.footerText ?? ""}
            onChange={(e) => set("footerText")(e.target.value)}
          />
        </div>
      </Panel>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : `Save ${label.toLowerCase()} template`}
        </Button>
      </div>
    </form>
    <TemplatePreview
      title={label}
      // Blank logo and watermark fall back to the company ones, as on the printed document.
      settings={{
        ...company,
        ...draft,
        logo: draft.logo || company.logo,
        watermark: draft.watermark || company.watermark,
      }}
    >
      <DocumentTerms label="Terms" terms={terms} />
    </TemplatePreview>
    </div>
  );
}
