import { requireUser, canOrganize } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { createEvent } from "@/app/actions/events";
import { EVENT_TYPES } from "@/lib/constants";

export const metadata = { title: "Create event" };
export default async function Page() {
  const me = await requireUser();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Create an event" subtitle={canOrganize(me) ? "Your event will be published right away." : "An admin will review your event before it’s published."} />
      <ActionForm action={createEvent} className="card space-y-4 p-6">
        <div><label className="label" htmlFor="title">Title</label><input id="title" name="title" className="input" required maxLength={100} /></div>
        <div><label className="label" htmlFor="type">Type</label><select id="type" name="type" className="input">{EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" className="input" rows={4} required /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="startsAt">Starts</label><input id="startsAt" name="startsAt" type="datetime-local" className="input" required /></div>
          <div><label className="label" htmlFor="endsAt">Ends (optional)</label><input id="endsAt" name="endsAt" type="datetime-local" className="input" /></div>
          <div><label className="label" htmlFor="location">Location</label><input id="location" name="location" className="input" required /></div>
          <div><label className="label" htmlFor="capacity">Capacity (optional)</label><input id="capacity" name="capacity" type="number" min={1} className="input" /></div>
        </div>
        <div><label className="label" htmlFor="image">Photo</label><input id="image" name="image" type="file" accept="image/*" className="text-sm" /></div>
        <Submit className="btn-primary w-full">{canOrganize(me) ? "Publish event" : "Submit for approval"}</Submit>
      </ActionForm>
    </div>
  );
}
