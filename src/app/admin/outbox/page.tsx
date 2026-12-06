import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { timeAgo } from "@/lib/format";

export default async function Page() {
  const rows = await db.select().from(schema.emailOutbox).orderBy(desc(schema.emailOutbox.id)).limit(100);
  return (
    <div className="space-y-3">
      <p className="muted text-base">Every Bloom letter is kept here. Residents read their own copies in the mailbox. A letter marked “Also sent by email” went out through the connected mail service too.</p>
      {rows.map((e) => (
        <details key={e.id} className="card p-4 text-sm">
          <summary className="flex cursor-pointer flex-wrap gap-2"><b>{e.subject}</b><span className="muted">to {e.to}</span><span className="chip ml-auto bg-forest-light text-forest">{e.deliveredVia === "resend" ? "Also sent by email" : "Mailbox"}</span><span className="muted text-sm">{timeAgo(e.createdAt)}</span></summary>
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-mist p-3 font-sans">{e.body}</pre>
        </details>
      ))}
    </div>
  );
}
