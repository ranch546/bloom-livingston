import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { TOWN } from "@/lib/town";
import { PetalPage } from "@/components/petal";
import { SafeImg } from "@/components/safe-img";
import { createPost } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/action-form";

export const metadata = { title: "Sunflower Buzz" };

/** Sample listings for the demo. Dates sit after the Dec 6, 2026 Gaicom Hackathon. */
const AFTER_GAICOM = [
  { date: "Mon, Dec 7", time: "6:00 PM", title: "Family Reading Night", place: "Livingston Public Library", detail: "10 Robert H. Harp Drive. A story hour in the public room, for kids and the grown-up who came with them." },
  { date: "Tue, Dec 8", time: "5:00 PM", title: "Community garden watering", place: "Community garden", detail: "One hour with the beds. Cans are by the gate. Sample listing." },
  { date: "Wed, Dec 9", time: "7:00 PM", title: "Monthly neighborhood meeting", place: "Community Center, Room B", detail: "Playground update, Main Street lighting, and a say from the block." },
  { date: "Fri, Dec 11", time: "9:00 AM", title: "Oak Park cleanup", place: "Oak Park", detail: "Gloves, bags, and a morning on the paths. Meet at the north entrance." },
  { date: "Sat, Dec 12", time: "2:00 PM", title: "Winter craft table", place: "Livingston Public Library", detail: "Paper stars and cocoa in the program room. Supplies are on the table." },
  { date: "Sun, Dec 13", time: "3:00 PM", title: "Sunday movie", place: "Livingston Public Library", detail: "A short film in the program room. Seats are first come. All ages." },
  { date: "Thu, Dec 17", time: "5:30 PM", title: "Carol sing at the Oval", place: "Memorial Oval", detail: "Robert H. Harp Drive, in front of Livingston High School. Bring a flashlight." },
  { date: "Fri, Dec 18", time: "8:00 AM", title: "Playground pancake breakfast", place: "Corner Bakery patio", detail: "A fundraiser morning for the playground. Sample listing, not a real charge." },
  { date: "Tue, Dec 22", time: "4:00 PM", title: "Toy and book swap", place: "Memorial Oval", detail: "Bring one, take one. Meet by the playground. Leave the extras on the bench." },
  { date: "Sat, Dec 26", time: "11:00 AM", title: "Winter green gathering", place: "Central Green", detail: "Cocoa, a short concert, and a lap around the green." },
  { date: "Sun, Jan 4", time: "11:00 AM", title: "New year walk", place: "Memorial Oval", detail: "One lap on the track, then cocoa by the 9/11 Memorial Garden." },
  { date: "Sat, Jan 9", time: "10:00 AM", title: "Coat drive", place: "Town Hall lobby", detail: "357 S. Livingston Avenue. Drop a coat you no longer wear. The lobby is the public building, not a home." },
  { date: "Sat, Jan 16", time: "1:00 PM", title: "Chess and cocoa", place: "Livingston Public Library", detail: "Boards out on the big tables. All ages. No signup." },
  { date: "Sat, Jan 23", time: "9:00 AM", title: "Open gym morning", place: "Livingston High School", detail: "The same school as Gaicom. Baskets up, sneakers on, neighbors welcome." },
  { date: "Sat, Jan 30", time: "2:00 PM", title: "Board game afternoon", place: "Livingston Public Library", detail: "Games on the big tables. Bring one if you have a favorite. Beginners welcome." },
];

export default async function Page() {
  const me = await requireUser();
  const good = await feedPosts(me.id, { category: "SunBuzz", limit: 8 });
  return (
    <PetalPage eyebrow={`Sunflower Buzz · ${TOWN.name}`} title="Spread the sunshine." lede="The Gaicom Hackathon, then the Livingston events that follow. Sample listings for this demo, and a neighbor’s good news." image="1449844908441-8829872d2607" alt="A quiet residential street in daylight">
      <article className="card overflow-hidden p-0">
        <div className="grid grid-cols-2 items-center">
          <SafeImg src="/sunflower/gaicom-hackathon.jpg" alt="Gaicom hackathon poster for Sunday, December 6, 2026, at Livingston High School" className="h-auto w-full bg-[#10141f] object-contain" />
          <div className="flex flex-col justify-center p-4 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">Sunday, December 6, 2026</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Gaicom Hackathon</h2>
            <p className="mt-2 font-display text-xl leading-snug sm:text-2xl">Code. Collaborate. Create impact.</p>
            <p className="mt-3 text-sm leading-relaxed sm:text-base">Livingston High School. Innovate today. Build a better tomorrow. Students, creators, and problem solvers build bold ideas with technology that makes a difference.</p>
            <p className="mt-3 text-sm leading-relaxed">Middle and high school students, developers, designers, and innovators. Generative AI for Community.</p>
          </div>
        </div>
      </article>

      <section>
        <h2 className="text-2xl">Coming up after Gaicom</h2>
        <p className="muted mt-1 text-sm">Sample events in Livingston, dated after Sunday, December 6, 2026. Not township announcements.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {AFTER_GAICOM.map((e) => (
            <article key={e.title} className="card p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">{e.date} · {e.time}</p>
              <h3 className="mt-1 text-xl">{e.title}</h3>
              <p className="mt-1 text-sm font-medium">{e.place}</p>
              <p className="mt-2 text-sm leading-relaxed">{e.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <h2 className="text-2xl">Neighbor good news</h2>
          <p className="muted text-sm">Written by residents. Not a township announcement.</p>
          {good.length ? good.map((p) => (
            <Link key={p.id} href={`/community/post/${p.id}`} className="card block p-4 hover:shadow-lg">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/50">{p.authorName} · neighbor note</p>
              <p className="mt-1 text-sm">{p.body}</p>
            </Link>
          )) : <p className="card p-5 text-sm">No Sunflower Buzz notes yet. Be the first kind sentence on the wall.</p>}
        </div>
        <ActionForm action={createPost} className="card h-fit space-y-3 p-5">
          <h2 className="text-xl">Add a note</h2>
          <p className="muted text-xs">Gratitude and good news only. Iris reads it before it goes up.</p>
          <input type="hidden" name="category" value="SunBuzz" />
          <label className="label" htmlFor="body">Note</label>
          <textarea id="body" name="body" className="input" rows={4} required maxLength={4000} placeholder="Something good that happened on the block…" />
          <Submit className="btn-primary w-full">Share on Sunflower Buzz</Submit>
        </ActionForm>
      </section>
    </PetalPage>
  );
}
