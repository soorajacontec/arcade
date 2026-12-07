import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";
import { CompanySettingsForm } from "@/components/settings/company-settings-form";
import { DocumentTemplateForm } from "@/components/settings/document-template-form";
import { TEMPLATE_TYPES } from "@/lib/document-templates";
import { cn } from "@/lib/utils";

export default async function TemplatesSettingsPage({
  searchParams,
}: PageProps<"/settings/templates">) {
  const { doc } = await searchParams;
  const active = TEMPLATE_TYPES.find((t) => t.slug === doc);

  const tabs = [{ slug: undefined, label: "Company" }, ...TEMPLATE_TYPES];

  return (
    <div className="flex flex-col gap-4">
      <nav className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.slug ? `/settings/templates?doc=${t.slug}` : "/settings/templates"}
            aria-current={t.slug === active?.slug ? "page" : undefined}
            className={cn(
              "rounded-full border px-3.5 py-1 text-sm font-medium",
              t.slug === active?.slug
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {active ? <TemplateEditor {...active} /> : <CompanyEditor />}
    </div>
  );
}

async function CompanyEditor() {
  const settings = await getCompanySettings();

  // Remount with fresh defaultValues whenever the saved data actually changes,
  // instead of leaving stale uncontrolled inputs mounted after a save.
  return (
    <CompanySettingsForm key={settings.updatedAt?.toISOString() ?? "new"} settings={settings} />
  );
}

async function TemplateEditor({ type, label }: (typeof TEMPLATE_TYPES)[number]) {
  const [template, company] = await Promise.all([
    prisma.documentTemplate.findUnique({ where: { type } }),
    getCompanySettings(),
  ]);

  return (
    <DocumentTemplateForm
      key={`${type}-${template?.updatedAt.toISOString() ?? "new"}`}
      type={type}
      label={label}
      template={template ?? {}}
      company={company}
    />
  );
}
