import Link from "next/link";
import type { ReactNode } from "react";
import { Settings2, Megaphone, Sparkles } from "lucide-react";
import { getUser } from "@/lib/auth";
import { projectCards, fundTotals, feedPosts, upcomingEvents, volunteerList } from "@/lib/queries";
import { rankProviders } from "@/lib/providers";
import { ProjectCard, ProviderCard, EventCard, VolunteerCard } from "@/components/cards";
import { PostCard } from "@/components/post-card";
import { SectionHeader, Empty } from "@/components/ui";
import { SafeImg } from "@/components/safe-img";
import { HelperChat } from "@/components/helper-chat";
import { money, pct, timeAgo } from "@/lib/format";
import { WelcomePanel } from "@/components/welcome-panel";
import { DASHBOARD_WIDGETS } from "@/lib/constants";
import { toggleWidget } from "./actions/profile";

export default async function Home({ searchParams }: { searchParams: Promise<{ customize?: string; welcome?: string }> }) {
  const user = await getUser();
  if (!user) return <Landing />;
  const sp = await searchParams;
  const hidden = new Set(user.dashboardPrefs.hidden);
  const show = (k: string) => !hidden.has(k);
  const [projects, totals, posts, announcements, providers, events, vol] = await Promise.all([
    projectCards({ status: ["ongoing", "upcoming"], limit: 3 }),
    fundTotals(),
    feedPosts(user.id, { sort: "trending", limit: 8, excludeAnnouncements: true }),
    feedPosts(user.id, { announcements: true, sort: "pinned", limit: 8 }),
    rankProviders({ userId: user.id, sort: "rating", limit: 4 }),
    upcomingEvents(user.id, 8),
    volunteerList(user.id, 3),
  ]);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = user.name === "Code Crusaders" ? user.name : user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl">
        <SafeImg src="/bloom-street.jpg" alt="A stone lane lined with flowerpots and pink geraniums" className="absolute inset-0 h-full w-full object-cover object-[center_42%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2A221C]/85 via-[#2A221C]/55 to-[#2A221C]/20" />
        <div className="relative p-8 text-white md:p-10">
          <p className="text-sm font-semibold tracking-wide text-white/80">{user.neighborhood}</p>
          <h1 className="mt-2 text-4xl md:text-5xl">{sp.welcome ? `Welcome to Bloom, ${first}.` : `${greet}, ${first}`}</h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-white/90 md:text-lg">
            {sp.welcome ? <>Your confirmation letter is in the <Link href="/mailbox" className="underline">mailbox</Link>. Your street stays off the public profile.</> : `${user.blockNumber ? `Block ${user.blockNumber}. ` : ""}${events.length ? `${events[0].title} is coming up ${timeAgoFuture(events[0].startsAt)}. ` : ""}Here’s the block, not the noise.`}
          </p>
        </div>
      </section>

      <div>
        <HelperChat compact enabled={false} initial={[]} providers={[]} firstName={first} canManage />
        <div className="mt-3 flex justify-end">
          <Link href={sp.customize ? "/" : "/?customize=1"} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5D6371] hover:underline"><Settings2 size={16} /> {sp.customize ? "Done customizing" : "Customize dashboard"}</Link>
        </div>
        {sp.customize && (
          <div className="card mt-3 p-5">
            <p className="text-base font-semibold">Choose what appears on your dashboard</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(DASHBOARD_WIDGETS).map(([k, label]) => (
                <form key={k} action={toggleWidget.bind(null, k)}>
                  <button className={`chip !px-3 !py-1.5 !text-sm border ${hidden.has(k) ? "border-black/10 bg-white text-charcoal/50 line-through" : "border-forest bg-forest-light text-forest"}`}>{label}</button>
                </form>
              ))}
            </div>
          </div>
        )}
      </div>

      {(show("announcements") || show("events") || show("feed")) && (
        <section className="grid items-start gap-6 lg:grid-cols-3">
          {show("announcements") && (
            <Lane title="Announcements" href="/community?filter=announcements">
              {announcements.length ? announcements.map((a) => (
                <Link key={a.id} href={`/community/post/${a.id}`} className={`card flex gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lg ${a.announcementType === "Emergency Notice" ? "bg-red-50 ring-1 ring-red-200" : "bg-petal text-white"}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${a.announcementType === "Emergency Notice" ? "bg-red-100 text-red-700" : "bg-white/15 text-white"}`}><Megaphone size={18} /></span>
                  <span className="min-w-0">
                    <span className={`text-sm font-semibold ${a.announcementType === "Emergency Notice" ? "text-red-700" : "text-white/80"}`}>{a.announcementType ?? "Announcement"} · {timeAgo(a.createdAt)}</span>
                    <span className="mt-1 line-clamp-3 block text-base leading-snug">{a.body}</span>
                  </span>
                </Link>
              )) : <Empty title="No announcements yet" />}
            </Lane>
          )}
          {show("events") && (
            <Lane title="Community events" href="/community/events" action="All events">
              {events.length ? events.map((e) => <EventCard key={e.id} e={e} />) : <Empty title="No upcoming events" />}
            </Lane>
          )}
          {show("feed") && (
            <Lane title="Posts" href="/community" action="Open feed">
              {posts.length ? posts.map((p) => <PostCard key={p.id} post={p} me={user} compact />) : <Empty title="No posts yet" />}
            </Lane>
          )}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {show("fund") && (
            <Link href="/projects" className="card flex flex-col justify-between bg-[#4E7A45] p-5 text-white transition hover:-translate-y-0.5 hover:shadow-lg sm:flex-row sm:items-end sm:gap-8">
              <span>
                <span className="flex items-center gap-2 text-base font-medium text-white/85"><Sparkles size={16} /> Community fund</span>
                <span className="mt-2 block font-display text-4xl font-semibold tracking-tight">{money(totals.raised_open)}</span>
                <span className="mt-1 block text-base text-white/80">of {money(totals.goal_open)} for projects on the block</span>
                {totals.live < totals.raised && <span className="mt-3 block text-sm text-white/70">Sample and test-mode money. Nothing real has been collected.</span>}
              </span>
              <span className="mt-5 min-w-0 flex-1 sm:mt-0 sm:max-w-sm">
                <span className="block h-2 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-white" style={{ width: `${pct(totals.raised_open, totals.goal_open)}%` }} /></span>
                <span className="mt-4 grid grid-cols-3 text-center text-base">
                  <span><span className="block font-semibold">{totals.backers}</span><span className="text-sm text-white/70">supporters</span></span>
                  <span><span className="block font-semibold">{money(totals.spent)}</span><span className="text-sm text-white/70">spent</span></span>
                  <span><span className="block font-semibold">{totals.completed}</span><span className="text-sm text-white/70">done</span></span>
                </span>
              </span>
            </Link>
          )}
          {show("projects") && (
            <section>
              <SectionHeader title="Featured projects" href="/projects" compact />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
            </section>
          )}
          {show("providers") && (
            <section>
              <SectionHeader title="Recommended by neighbors" href="/helper/providers" action="Directory" compact />
              <div className="grid gap-3 sm:grid-cols-2">{providers.map((p) => <ProviderCard key={p.id} p={p} />)}</div>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          {show("volunteer") && (
            <section>
              <SectionHeader title="Volunteer" href="/community/volunteer" compact />
              <div className="space-y-3">{vol.map((v) => <VolunteerCard key={v.id} v={v} />)}</div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Lane({ title, href, action, children }: { title: string; href: string; action?: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <SectionHeader title={title} href={href} action={action} compact />
      <div className="max-h-80 space-y-3 overflow-y-auto overscroll-y-contain pr-1 [scrollbar-color:#8E4536_transparent] [scrollbar-width:thin]">
        {children}
      </div>
    </section>
  );
}

function timeAgoFuture(d: Date) {
  const days = Math.round((new Date(d).getTime() - Date.now()) / 86400_000);
  return days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

function Landing() {
  return <WelcomePanel />;
}
