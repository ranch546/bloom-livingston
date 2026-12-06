import Link from "next/link";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { PageHeader, StatusChip, Empty } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { answerMyRequest, createMyListing, saveWorkingHours, updateMyListing } from "@/app/actions/providers";
import { PROVIDER_CATEGORIES } from "@/lib/constants";
import { DAY_NAMES, labelFor, parseHours } from "@/lib/hours";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Provider" };

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const me = await getUser();
  const sp = await searchParams;
  if (!me) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <PageHeader title="Provider" subtitle="List a service after you have an account. Email is the user id. The password is the one you choose when you join." />
        <section className="card space-y-4 p-6">
          <p>Register first, the same way every neighbor does. Then come back here to add your phone, your work, and your hours.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register?next=/provider" className="btn-primary">Create an account</Link>
            <Link href="/login?next=/provider" className="btn-secondary">Log in</Link>
          </div>
        </section>
      </div>
    );
  }
  const mine = and(eq(schema.providers.addedBy, me.id), eq(schema.providers.status, "active"));
  const list = await db.select({
    id: schema.providers.id,
    name: schema.providers.name,
    category: schema.providers.category,
    phone: schema.providers.phone,
    email: schema.providers.email,
    description: schema.providers.description,
    hours: schema.providers.hours,
  }).from(schema.providers).where(mine).orderBy(asc(schema.providers.name));
  const picked = Number(sp.id);
  const current = list.find((p) => p.id === picked) ?? list[0];
  const hours = parseHours(current?.hours);
  const requests = current
    ? (await db.execute(sql`select a.id, a.status, a.details, a.requested_slot slot, a.requested_for "date", u.name resident from appointments a join users u on u.id = a.user_id where a.provider_id = ${current.id} order by a.created_at desc limit 20`)) as unknown as { id: number; status: string; details: string; slot: string | null; date: Date | null; resident: string }[]
    : [];
  const notes = current
    ? (await db.execute(sql`select appointment_id "appointmentId", body from provider_messages where provider_id = ${current.id} order by created_at desc`)) as unknown as { appointmentId: number | null; body: string }[]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader title="Provider" subtitle={`Signed in as ${me.email}. Add a service on this account. Neighbors only see times that are still open.`} />
      {!me.emailVerifiedAt && <p className="rounded-xl bg-beige px-4 py-3 text-sm">Confirm your email before a listing can be saved. The letter is in your <Link href="/mailbox" className="font-semibold underline">mailbox</Link>.</p>}
      <section className="card p-5">
        <h2 className="text-xl font-semibold">Add a listing</h2>
        <ActionForm action={createMyListing} resetOnSuccess className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="biz">Business name</label><input id="biz" name="name" className="input" required /></div>
          <div>
            <label className="label" htmlFor="cat">Category</label>
            <select id="cat" name="category" className="input" required defaultValue="Plumbers">
              {PROVIDER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" className="input" required /></div>
          <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="about">What you do</label><textarea id="about" name="description" className="input" rows={3} required /></div>
          <Submit className="btn-primary sm:col-span-2">Add listing</Submit>
        </ActionForm>
      </section>

      {!current && <Empty title="You have no listing yet" />}
      {current && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {list.map((p) => (
              <Link key={p.id} href={`/provider?id=${p.id}`} className={`chip shrink-0 border ${p.id === current.id ? "border-forest bg-forest text-white" : "border-charcoal/15 bg-white"}`}>{p.name}</Link>
            ))}
          </div>
          <section className="card p-5">
            <h2 className="text-xl font-semibold">Listing details</h2>
            <ActionForm action={updateMyListing} className="mt-4 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="providerId" value={current.id} />
              <div><label className="label" htmlFor="ename">Business name</label><input id="ename" name="name" className="input" defaultValue={current.name} required /></div>
              <div className="text-sm"><p className="label">Category</p><p className="py-3">{current.category}</p></div>
              <div><label className="label" htmlFor="ephone">Phone</label><input id="ephone" name="phone" className="input" defaultValue={current.phone ?? ""} required /></div>
              <div><label className="label" htmlFor="eemail">Email</label><input id="eemail" name="email" type="email" className="input" defaultValue={current.email ?? ""} /></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="edesc">What you do</label><textarea id="edesc" name="description" className="input" rows={3} defaultValue={current.description} required /></div>
              <Submit className="btn-primary sm:col-span-2">Save details</Submit>
            </ActionForm>
          </section>
          <section className="card p-5">
            <h2 className="text-xl font-semibold">Working hours</h2>
            <p className="muted mt-1 text-sm">Two blocks a day at most. Leave a day blank when you are closed. A block drops off the calendar after someone requests it.</p>
            <ActionForm action={saveWorkingHours} className="mt-4 space-y-3">
              <input type="hidden" name="providerId" value={current.id} />
              {DAY_NAMES.map((day) => {
                const blocks = hours[day.key] ?? [];
                return (
                  <div key={day.key} className="grid items-center gap-2 sm:grid-cols-[7.5rem_1fr]">
                    <p className="text-sm font-semibold">{day.label}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {[0, 1].map((i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input type="time" name={`${day.key}${i}s`} defaultValue={blocks[i]?.[0] ?? ""} className="input" aria-label={`${day.label} block ${i + 1} start`} />
                          <span className="text-sm">to</span>
                          <input type="time" name={`${day.key}${i}e`} defaultValue={blocks[i]?.[1] ?? ""} className="input" aria-label={`${day.label} block ${i + 1} end`} />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              <Submit className="btn-primary">Save hours</Submit>
            </ActionForm>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Requests</h2>
            {!requests.length && <Empty title="No requests yet" />}
            {requests.map((a) => {
              const note = notes.find((n) => n.appointmentId === a.id);
              const when = a.slot?.includes("|") ? labelFor(a.slot) : [a.slot, a.date && fmtDate(a.date)].filter(Boolean).join(" · ");
              return (
                <article key={a.id} className="card p-5 text-sm">
                  <div className="flex flex-wrap items-center gap-2"><b>{a.resident}</b><StatusChip status={a.status} /><span className="ml-auto">{when || "Time not set"}</span></div>
                  <p className="mt-2 whitespace-pre-line rounded-xl bg-mist px-3 py-3">{note?.body ?? a.details}</p>
                  {a.status === "requested" && (
                    <form action={answerMyRequest.bind(null, a.id)} className="mt-3 flex flex-wrap gap-2">
                      <button name="decision" value="confirmed" className="btn-primary !py-1.5">Confirm this time</button>
                      <button name="decision" value="declined" className="btn-secondary !py-1.5">Decline</button>
                    </form>
                  )}
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
