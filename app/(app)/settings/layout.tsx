import { Settings } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Settings}
        tone="teal"
        title="Settings"
        description="Manage staff, roles, document templates, old records and maintenance."
      />
      <SettingsNav />
      {children}
    </div>
  );
}
