import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/ui-kit";
import { ChangePasswordForm } from "@/components/users/change-password-form";

export default function AccountPage() {
  return (
    <div className="max-w-md">
      <PageHeader title="Change password" description="You will be asked to sign in again." />
      <Panel>
        <ChangePasswordForm />
      </Panel>
    </div>
  );
}
