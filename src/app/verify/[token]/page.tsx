import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { verifyEmailToken } from "@/app/actions/auth";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const ok = await verifyEmailToken((await params).token);
  return (
    <AuthShell title={ok ? "Email verified" : "Link expired"}>
      <p className="muted">{ok ? "Thanks! Your account is fully set up." : "This verification link is invalid or has expired. Log in and request a new one from Settings."}</p>
      <Link href="/" className="btn-primary mt-6">Go to Bloom</Link>
    </AuthShell>
  );
}
