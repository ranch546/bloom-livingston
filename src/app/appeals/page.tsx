import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { ActionForm, Submit } from "@/components/action-form";
import { appealDecision } from "@/app/actions/trust";

export const metadata = { title: "Appeal" };

export default async function Page() {
  await requireUser();
  return (
    <PetalPage eyebrow="Trust desk" title="A person reads the appeal." lede="Iris can hold or block a post. Iris cannot decide that it was wrong. Write what happened. Don’t paste the original text if it included something private." image="1457369804613-52c61a468e7d" alt="An open notebook">
      <ActionForm action={appealDecision} className="card max-w-xl space-y-3 p-5">
        <label className="label" htmlFor="note">What should be reconsidered?</label>
        <textarea id="note" name="note" required minLength={10} rows={5} className="input" placeholder="The note I wrote about the library hours was held. It was a correction, not an insult." />
        <Submit className="btn-primary">Send appeal</Submit>
      </ActionForm>
    </PetalPage>
  );
}
