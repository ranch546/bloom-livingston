import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Submit } from "@/components/action-form";
import { forgotPassword } from "@/app/actions/auth";

export const metadata = { title: "Reset password" };
export default function Page() {
  return (
    <AuthShell title="Reset your password" subtitle="We’ll email you a link to choose a new one.">
      <ActionForm action={forgotPassword} className="space-y-4">
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" required /></div>
        <Submit className="btn-primary w-full !py-3" pendingText="Sending…">Send reset link</Submit>
      </ActionForm>
      <p className="muted mt-6 text-center text-sm"><Link href="/login" className="link">Back to log in</Link></p>
    </AuthShell>
  );
}
