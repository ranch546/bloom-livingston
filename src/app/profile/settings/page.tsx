import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { ProfileTabs } from "@/components/section-tabs";
import { PageHeader, Avatar } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { updateProfile, updatePrivacy, updateNotifPrefs } from "@/app/actions/profile";
import { changePassword, resendVerification, logoutEverywhere, deleteAccount } from "@/app/actions/auth";
import { unblockUser } from "@/app/actions/community";
import { NOTIF_TYPES } from "@/lib/constants";

export const metadata = { title: "Settings" };
export default async function Page() {
  const me = await requireUser();
  const blocked = (await db.execute(sql`select u.id, u.name from blocks b join users u on u.id=b.blocked_id where b.blocker_id=${me.id}`)) as unknown as { id: number; name: string }[];
  const radio = (name: string, value: string, label: string, current: string) => (
    <label className="flex items-center gap-2 text-sm"><input type="radio" name={name} value={value} defaultChecked={current === value} className="accent-forest" /> {label}</label>
  );
  return (
    <div>
      <PageHeader title="Settings" />
      <ProfileTabs active="settings" />
      <div className="mx-auto max-w-2xl space-y-6">
        <ActionForm action={updateProfile} className="card space-y-4 p-6" >
          <h2 id="about" className="h2 scroll-mt-24">About me</h2>
          <div className="flex items-center gap-4"><Avatar name={me.name} src={me.avatarUrl} size={64} /><div className="space-y-1"><input type="file" name="avatar" accept="image/*" className="text-sm" aria-label="Profile photo" />{me.avatarUrl && <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="removeAvatar" /> Remove photo</label>}</div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Display name</label><input id="name" name="name" className="input" defaultValue={me.name} required /></div>
            <div><label className="label" htmlFor="neighborhood">Town</label><input id="neighborhood" name="neighborhood" className="input" defaultValue="Livingston" readOnly />{me.blockNumber && <p className="muted mt-1 text-xs">Public block: {me.blockNumber}. Your street is not shown here.</p>}</div>
            <div><label className="label" htmlFor="generalLocation">Public note</label><input id="generalLocation" name="generalLocation" className="input" defaultValue={me.generalLocation ?? ""} placeholder="Optional. No house number." /></div>
            <div><label className="label" htmlFor="phone">Phone (private, never shown)</label><input id="phone" name="phone" className="input" defaultValue={me.phone ?? ""} /></div>
          </div>
          <div><label className="label" htmlFor="bio">About me</label><textarea id="bio" name="bio" className="input" rows={4} maxLength={400} defaultValue={me.bio ?? ""} placeholder="A short biography. No street or house number." /></div>
          <Submit>Save profile</Submit>
        </ActionForm>

        <ActionForm action={updatePrivacy} className="card space-y-4 p-6">
          <h2 className="h2">Privacy</h2>
          <fieldset><legend className="label">Who can see my profile</legend><div className="flex flex-wrap gap-4">{radio("profileVisibility", "everyone", "Everyone", me.privacy.profileVisibility)}{radio("profileVisibility", "neighbors", "Neighbors in my neighborhood", me.privacy.profileVisibility)}{radio("profileVisibility", "private", "Only me", me.privacy.profileVisibility)}</div></fieldset>
          <fieldset><legend className="label">Who can message me</legend><div className="flex flex-wrap gap-4">{radio("whoCanMessage", "everyone", "Everyone", me.privacy.whoCanMessage)}{radio("whoCanMessage", "neighbors", "Neighbors", me.privacy.whoCanMessage)}{radio("whoCanMessage", "nobody", "Nobody", me.privacy.whoCanMessage)}</div></fieldset>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="showContributions" defaultChecked={me.privacy.showContributions} className="mt-0.5 accent-forest" /><span>Show my name on projects I support <span className="muted block text-xs">Amounts are never shown publicly, either way.</span></span></label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="showActivity" defaultChecked={me.privacy.showActivity} className="mt-0.5 accent-forest" /><span>Show my activity publicly <span className="muted block text-xs">Event RSVPs, recommendations, badges and posts on my profile.</span></span></label>
          <Submit>Save privacy</Submit>
        </ActionForm>

        <ActionForm action={updateNotifPrefs} className="card space-y-4 p-6">
          <h2 id="notifications" className="h2 scroll-mt-24">Notification settings</h2>
          <div className="grid gap-2 sm:grid-cols-2">{Object.entries(NOTIF_TYPES).map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={`t_${k}`} defaultChecked={!me.notifPrefs.muted.includes(k)} className="accent-forest" /> {l}</label>)}</div>
          <div className="space-y-2 border-t border-black/5 pt-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="email" defaultChecked={me.notifPrefs.email} className="accent-forest" /> Email me about messages, appointments and announcements</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="push" defaultChecked={me.notifPrefs.push} className="accent-forest" /> Push notifications on this device</label>
          </div>
          <Submit>Save notification settings</Submit>
        </ActionForm>

        <section id="security" className="card space-y-4 p-6">
          <h2 className="h2">Account security</h2>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>Email: <b>{me.email}</b></span>
            {me.emailVerifiedAt ? <span className="chip bg-forest-light text-forest">Verified</span> : (
              <ActionForm action={resendVerification}><Submit className="btn-secondary !py-1.5 text-sm">Send a confirmation letter</Submit></ActionForm>
            )}
            <a className="link" href="/mailbox">Open mailbox</a>
          </div>
          <ActionForm action={changePassword} resetOnSuccess className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="current">Current password</label><input id="current" name="current" type="password" className="input" autoComplete="current-password" required /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="password">New password</label><input id="password" name="password" type="password" className="input" minLength={10} autoComplete="new-password" required /></div>
            <Submit className="btn-secondary w-fit">Change password</Submit>
          </ActionForm>
          <form action={logoutEverywhere} className="border-t border-black/5 pt-4"><button className="btn-ghost text-red-600">Sign out of all devices</button></form>
        </section>

        <ActionForm action={deleteAccount} className="card space-y-3 border-red-200 p-6">
          <h2 className="h2">Delete account</h2>
          <p className="text-sm leading-relaxed">This removes your login, messages, and reviews. It does not remove a project, event, or volunteer shift you still organize. Type DELETE and your password.</p>
          <label className="label" htmlFor="delete-confirm">Type DELETE</label>
          <input id="delete-confirm" name="confirm" className="input" autoComplete="off" required />
          <label className="label" htmlFor="delete-password">Password</label>
          <input id="delete-password" name="password" type="password" className="input" autoComplete="current-password" required />
          <Submit className="btn-danger">Delete my account</Submit>
        </ActionForm>

        <section className="card p-6">
          <h2 className="h2 mb-3">Blocked neighbors</h2>
          {blocked.length ? <ul className="space-y-2">{blocked.map((b) => <li key={b.id} className="flex items-center justify-between text-sm">{b.name}<form action={unblockUser.bind(null, b.id)}><button className="link">Unblock</button></form></li>)}</ul> : <p className="muted text-sm">You haven’t blocked anyone.</p>}
        </section>
      </div>
    </div>
  );
}
