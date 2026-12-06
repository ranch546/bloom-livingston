import { AuthShell } from "@/components/auth-shell";
import { WelcomeGate } from "@/components/welcome-gate";
import { login, register } from "@/app/actions/auth";
import { TOWN } from "@/lib/town";

export function WelcomePanel({ next, reset, start = "login", title = "Welcome now" }: { next?: string; reset?: boolean; start?: "login" | "join"; title?: string }) {
  return (
    <AuthShell reel title={title}>
      {reset ? <p className="mb-4 rounded-xl bg-forest-light px-3 py-2 text-sm text-forest">Password updated. Please log in with your new password.</p> : null}
      <WelcomeGate loginAction={login} registerAction={register} next={next} zip={TOWN.zip} start={reset ? "login" : start} />
    </AuthShell>
  );
}
