import { redirect } from "next/navigation";
import { WelcomePanel } from "@/components/welcome-panel";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Join" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getUser()) redirect("/");
  const next = (await searchParams).next;
  const back = next?.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return <WelcomePanel next={back} start="join" />;
}
