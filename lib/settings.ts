import { prisma } from "@/lib/prisma";
import type { TemplateType } from "@/lib/document-templates";

/**
 * Company letterhead + per-document terms, used on Quote/PO/Invoice templates.
 * Singleton in practice — reads the first (only) row, or a set of empty
 * defaults if the admin hasn't configured it yet.
 */
export async function getCompanySettings() {
  const settings = await prisma.companySettings.findFirst();

  return (
    settings ?? {
      id: null as string | null,
      companyName: "",
      logo: null as string | null,
      watermark: null as string | null,
      address: null as string | null,
      phone: null as string | null,
      email: null as string | null,
      taxId: null as string | null,
      bankDetails: null as string | null,
      quoteTerms: null as string | null,
      poTerms: null as string | null,
      invoiceTerms: null as string | null,
      updatedAt: null as Date | null,
    }
  );
}

export type CompanySettings = Awaited<ReturnType<typeof getCompanySettings>>;

/** Company settings with one document type's layout applied on top. */
export async function getDocumentSettings(type: TemplateType) {
  const [company, template] = await Promise.all([
    getCompanySettings(),
    prisma.documentTemplate.findUnique({ where: { type } }),
  ]);

  return {
    ...company,
    logo: template?.logo || company.logo,
    watermark: template?.watermark || company.watermark,
    headerImage: template?.headerImage ?? null,
    headerText: template?.headerText ?? null,
    footerImage: template?.footerImage ?? null,
    footerText: template?.footerText ?? null,
  };
}

export type DocumentSettings = Awaited<ReturnType<typeof getDocumentSettings>>;
