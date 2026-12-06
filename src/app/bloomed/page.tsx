import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { TOWN } from "@/lib/town";

export const metadata = { title: "How Bloom Bloomed" };

const TEAM = [
  { name: "Arjun", age: "12" },
  { name: "Reyansh", age: "13" },
  { name: "Sakthi", age: "10" },
];

export default async function Page() {
  await requireUser();
  return (
    <PetalPage
      eyebrow={`How Bloom Bloomed · ${TOWN.name}`}
      title="How Bloom bloomed."
      lede="Our journey began when GAICOM presented us with a challenge: use artificial intelligence to identify a real-world problem in our community and develop an innovative solution."
      image="1462275646964-a0e3386b89fa"
      alt="Blossoms on a branch"
    >
      <article className="card p-6 md:p-8">
        <p className="text-base leading-relaxed">What initially seemed like a competition quickly became an opportunity to engage, learn, experiment, and prosper as young innovators. The challenge encouraged us to think beyond the classroom, explore real-world problems, and discover how technology could make a meaningful difference.</p>
      </article>

      <section>
        <h2 className="text-3xl">Three young innovators</h2>
        <p className="mt-2 max-w-3xl text-base leading-relaxed">Arjun, Reyansh, and Sakthi shared one common vision: making everyday community life easier, smarter, and more connected.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {TEAM.map((m) => (
            <li key={m.name} className="card p-5">
              <p className="font-display text-4xl leading-none">{m.name}</p>
              <p className="mt-2 text-sm font-semibold text-forest">Age {m.age}</p>
            </li>
          ))}
        </ul>
      </section>

      <article className="card p-6 md:p-8">
        <h2 className="text-3xl">What we noticed</h2>
        <p className="mt-3 text-base leading-relaxed">It all began when we noticed how complicated simple neighborhood tasks could become. Important messages were scattered across different group chats, finding reliable local businesses and reviews required endless searching, scheduling appointments was time-consuming, and discovering town events, community initiatives, and local funding projects wasn’t always easy.</p>
        <p className="mt-4 font-display text-2xl leading-snug">What if everything a community needed could exist in one place?</p>
      </article>

      <article className="card p-6 md:p-8">
        <h2 className="text-3xl">We asked before we built</h2>
        <p className="mt-3 text-base leading-relaxed">Rather than immediately jumping into development, we began brainstorming solutions, exploring four initial concepts, and creating a Google Form to gather feedback and understand what residents actually needed. This research helped us recognize that people didn’t need another social media platform; they needed a smarter, more organized way to interact with their communities.</p>
      </article>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">The seed</p>
          <h2 className="mt-2 text-3xl">BlockBridge AI</h2>
          <p className="mt-3 text-base leading-relaxed">With these insights, we developed our first prototype, BlockBridge AI, which introduced our vision of combining neighborhood communication, local business discovery, appointment management, community events, and collaborative funding into one platform.</p>
        </article>
        <article className="card bg-forest p-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">What grew</p>
          <h2 className="mt-2 text-3xl text-white">Bloom</h2>
          <p className="mt-3 text-base leading-relaxed text-white/90">As we continued experimenting, researching, and refining our ideas, we realized our vision could grow beyond its original boundaries. We revisited our features, explored new possibilities, and focused on making the platform more inclusive, accessible, and intelligent through AI. Eventually, this evolution gave rise to Bloom.</p>
        </article>
      </section>

      <article className="card p-6 md:p-8">
        <p className="font-display text-2xl leading-snug">Just like a flower grows from a small seed, Bloom developed from a simple idea into something much bigger through teamwork, creativity, research, and continuous improvement.</p>
        <p className="mt-3 text-base leading-relaxed">BlockBridge AI was our seed, and Bloom became the result of everything we learned along the way.</p>
        <p className="mt-4 text-base font-semibold leading-relaxed">We started with a challenge from GAICOM, turned it into an opportunity to innovate, and ultimately grew a vision for helping entire communities bloom.</p>
      </article>
    </PetalPage>
  );
}
