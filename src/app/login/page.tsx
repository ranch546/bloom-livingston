import { redirect } from "next/navigation";
import { WelcomePanel } from "@/components/welcome-panel";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Join your community" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; join?: string }> }) {
  if (await getUser()) redirect("/");
  const sp = await searchParams;
  return <WelcomePanel title="Join your community" next={sp.next} reset={Boolean(sp.reset)} start={sp.join ? "join" : "login"} />;
}
