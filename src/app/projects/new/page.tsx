import { requireUser } from "@/lib/auth";
import { ProjectTabs } from "@/components/section-tabs";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { proposeProject } from "@/app/actions/projects";
import { PROJECT_CATEGORIES } from "@/lib/constants";

export const metadata = { title: "Propose a project" };
export default async function Page() {
  const me = await requireUser();
  return (
    <div>
      <PageHeader title="Propose a project" subtitle="Have an idea to improve the neighborhood? Admins review every proposal before it opens for contributions." />
      <ProjectTabs active="new" />
      {!me.emailVerifiedAt ? <p className="card p-6">Please verify your email before submitting a proposal.</p> : (
        <ActionForm action={proposeProject} className="card mx-auto max-w-2xl space-y-4 p-6">
          <div><label className="label" htmlFor="title">Project title</label><input id="title" name="title" className="input" required maxLength={100} /></div>
          <div><label className="label" htmlFor="summary">One-sentence summary</label><input id="summary" name="summary" className="input" required maxLength={200} /></div>
          <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" className="input" rows={6} required maxLength={5000} placeholder="What will you do, why does it matter, and who’s involved?" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="category">Category</label><select id="category" name="category" className="input">{PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="label" htmlFor="location">Location</label><input id="location" name="location" className="input" required placeholder="e.g. Oak Park, north entrance" /></div>
            <div><label className="label" htmlFor="budget">Estimated budget ($)</label><input id="budget" name="budget" type="number" min={100} step="1" className="input" required /></div>
            <div><label className="label" htmlFor="goal">Funding goal ($)</label><input id="goal" name="goal" type="number" min={100} step="1" className="input" required /></div>
            <div><label className="label" htmlFor="timeline">Timeline</label><input id="timeline" name="timeline" className="input" required placeholder="e.g. 3 months after funding" /></div>
            <div><label className="label" htmlFor="estCompletion">Estimated completion</label><input id="estCompletion" name="estCompletion" type="date" className="input" required /></div>
          </div>
          <div><label className="label" htmlFor="benefits">Expected community benefits</label><textarea id="benefits" name="benefits" className="input" rows={3} required maxLength={1000} /></div>
          <div><label className="label" htmlFor="photos">Photos (up to 5, the first becomes the cover)</label><input id="photos" name="photos" type="file" accept="image/*" multiple className="text-sm" /></div>
          <Submit className="btn-primary w-full !py-3" pendingText="Submitting…">Submit for review</Submit>
        </ActionForm>
      )}
    </div>
  );
}
