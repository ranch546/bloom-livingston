import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { getUser } from "@/lib/auth";
import { unreadCounts } from "@/lib/services";
import { NavBar } from "@/components/nav";
import { TOWN } from "@/lib/town";

const sans = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: { default: `${TOWN.mark} · ${TOWN.name}`, template: `%s · ${TOWN.mark}` },
  description: `${TOWN.tagline} A private neighborhood for ${TOWN.name} only. Facts from the township, help from the block, and a moderator that keeps the noise down.`,
};
export const viewport: Viewport = { themeColor: "#D0A198", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const counts = user ? await unreadCounts(user.id) : { notifications: 0, messages: 0 };
  const testMode = !process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.startsWith("sk_test_");
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        <style>{`:root{--color-forest:#B83B6B;--color-forest-dark:#8F2E56;--color-forest-light:#F6E4EA;--color-rose:#D0A198;--color-rose-deep:#A27E77;--color-petal:#B83B6B;--color-leaf:#4E7A45;--color-charcoal:#1C2433;--color-mist:#E5D8C6}body{background-color:#E5D8C6}`}</style>
        <NavBar user={user ? { id: user.id, name: user.name, avatarUrl: user.avatarUrl, role: user.role, verified: !!user.emailVerifiedAt } : null} initialCounts={counts} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-3 md:px-6 md:pb-16">{children}</main>
        <footer className="border-t border-charcoal/10 bg-paper px-4 py-10 pb-28 text-sm lg:pb-10">
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="text-lg">{TOWN.mark}</p>
              <p className="mt-1">{TOWN.tagline}</p>
              <p className="muted mt-2 max-w-sm text-xs">{TOWN.line} This town is {TOWN.name}, {TOWN.state}. Other towns are separate.</p>
            </div>
            <div className="flex flex-col gap-1">
              <Link href="/faq" className="hover:underline">FAQ</Link>
              <Link href="/standards" className="hover:underline">Standards</Link>
              <Link href="/verify" className="hover:underline">Privacy shield</Link>
              <Link href="/roadmap" className="hover:underline">Other towns</Link>
              <Link href="/lifeline" className="hover:underline">Lifeline</Link>
            </div>
            <p className="muted text-xs">{testMode ? "Payments are in test mode. No real money is charged." : "Payments are live."} Documents used for a residency check are never uploaded.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
