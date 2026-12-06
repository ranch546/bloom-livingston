import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Submit } from "@/components/action-form";
import { resetPassword } from "@/app/actions/auth";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <AuthShell title="Choose a new password">
      <ActionForm action={resetPassword} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div><label className="label" htmlFor="password">New password</label><input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required /></div>
        <div><label className="label" htmlFor="confirm">Confirm password</label><input className="input" id="confirm" name="confirm" type="password" autoComplete="new-password" required /></div>
        <Submit className="btn-primary w-full !py-3">Update password</Submit>
      </ActionForm>
    </AuthShell>
  );
}
