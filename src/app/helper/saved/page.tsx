import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { HelperTabs } from "@/components/section-tabs";
import { PageHeader, Empty, VerifiedBadge } from "@/components/ui";
import { SafeImg } from "@/components/safe-img";
import { removeContact } from "@/app/actions/providers";
import { Send, Trash2, Phone } from "lucide-react";

export const metadata = { title: "Saved contacts" };
export default async function Page() {
  const me = await requireUser();
  const rows = (await db.execute(sql`select s.list_name "listName", s.note, p.id, p.name, p.category, p.phone, p.image_url "imageUrl", p.verified from saved_contacts s join providers p on p.id=s.provider_id where s.user_id=${me.id} order by s.list_name, p.name`)) as unknown as { listName: string; note: string | null; id: number; name: string; category: string; phone: string | null; imageUrl: string | null; verified: boolean }[];
  const lists = [...new Set(rows.map((r) => r.listName))];
  return (
    <div>
      <PageHeader title="Saved contacts" subtitle="Your trusted providers, organized your way. Notes are private to you." />
      <HelperTabs active="saved" />
      {!rows.length && <Empty title="No saved providers yet"><Link className="link" href="/helper/providers">Browse the directory</Link> or ask the AI Helper to save one.</Empty>}
      <div className="space-y-8">
        {lists.map((l) => (
          <section key={l}>
            <h2 className="h2 mb-3">{l}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {rows.filter((r) => r.listName === l).map((r) => (
                <div key={r.id} className="card flex gap-3 p-4">
                  <SafeImg src={r.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/helper/providers/${r.id}`} className="font-semibold hover:underline">{r.name}</Link>
                    <p className="muted text-xs">{r.category}</p>
                    {r.verified && <VerifiedBadge />}
                    {r.note && <p className="mt-1 rounded-lg bg-beige px-2 py-1 text-sm">📝 {r.note}</p>}
                    <div className="mt-2 flex gap-1">
                      {r.phone && <a href={`tel:${r.phone}`} className="btn-ghost !px-2 !py-1 text-xs"><Phone size={13} /> Call</a>}
                      <Link href={`/messages/new?shareType=provider&shareId=${r.id}`} className="btn-ghost !px-2 !py-1 text-xs"><Send size={13} /> Share</Link>
                      <Link href={`/helper/providers/${r.id}`} className="btn-ghost !px-2 !py-1 text-xs">Edit</Link>
                      <form action={removeContact.bind(null, r.id)}><button className="btn-ghost !px-2 !py-1 text-xs text-red-600"><Trash2 size={13} /> Remove</button></form>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
