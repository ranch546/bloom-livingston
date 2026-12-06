import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { ResidencyScanner } from "@/components/scanner";
import { TOWN } from "@/lib/town";

export const metadata = { title: "Residency check" };

export default async function Page() {
  const me = await requireUser();
  return (
    <PetalPage eyebrow="Privacy shield" title="Prove the block. Keep the document." lede={`${TOWN.name} checks that you belong to this town. The scan runs in your browser. We store a status word, not the picture and not the text it read.`} image="1450101499163-c8848c66ca85" alt="Paper on a desk, no readable personal details">
      <div className="card p-5 text-sm leading-relaxed">
        <p>A browser check can be altered by someone who rewrites the page. That is why the result is called <b>preliminary</b>. It is not authenticated residency. Posting, messaging, and the fund already require a verified email. Anything that must be limited to confirmed residents is decided by a person in admin, not by this scan alone.</p>
      </div>
      <ResidencyScanner person={{ name: me.name, street: me.street, zip: me.zip ?? "", block: me.blockNumber, status: me.residencyStatus }} />
    </PetalPage>
  );
}
