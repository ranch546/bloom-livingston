"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Heart, MessageCircle, Bookmark, Share2, MoreHorizontal, Pin, Megaphone, Flag, Trash2, Link2, Send } from "lucide-react";
import { Avatar } from "./ui";
import { SafeImg } from "./safe-img";
import { timeAgo } from "@/lib/format";
import { toggleLike, toggleSave, sharePost, report, deletePost, togglePin } from "@/app/actions/community";
import type { FeedPost } from "@/lib/queries";
import { postCategoryLabel } from "@/lib/constants";

export function PostCard({ post, me, shared, compact = false }: { post: FeedPost; me: { id: number; role: string }; shared?: FeedPost | null; compact?: boolean }) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likes);
  const [saved, setSaved] = useState(post.savedByMe);
  const [menu, setMenu] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [, start] = useTransition();
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 3500); };

  return (
    <article className={`card overflow-hidden ${post.isAnnouncement ? "ring-1 ring-forest/30" : ""}`}>
      {post.isAnnouncement && (
        <div className={`flex items-center gap-2 px-5 py-2 text-xs font-semibold ${post.announcementType === "Emergency Notice" ? "bg-red-50 text-red-700" : "bg-forest-light text-forest"}`}>
          <Megaphone size={14} /> {post.announcementType ?? "Announcement"} {post.pinned && <span className="ml-auto inline-flex items-center gap-1"><Pin size={12} /> Pinned</span>}
        </div>
      )}
      <div className="p-5">
        <header className="flex items-start gap-3">
          <Link href={`/residents/${post.authorId}`}><Avatar name={post.authorName} src={post.authorAvatar} /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2">
              <Link href={`/residents/${post.authorId}`} className="font-semibold hover:underline">{post.authorName}</Link>
              {post.authorRole === "admin" && <span className="chip bg-charcoal text-white">Admin</span>}
            </div>
            <p className="muted text-xs">{postCategoryLabel(post.category)} · {timeAgo(post.createdAt)}</p>
          </div>
          <div className="relative">
            <button className="btn-ghost !p-2" aria-label="More options" onClick={() => setMenu(!menu)}><MoreHorizontal size={18} /></button>
            {menu && (
              <div className="absolute right-0 z-10 mt-1 w-48 overflow-hidden rounded-xl border border-black/5 bg-white py-1 text-sm shadow-lg" onMouseLeave={() => setMenu(false)}>
                <MenuBtn icon={<Link2 size={15} />} onClick={() => { navigator.clipboard?.writeText(`${location.origin}/community/post/${post.id}`); setMenu(false); say("Link copied"); }}>Copy link</MenuBtn>
                <MenuBtn icon={<Send size={15} />} onClick={() => { location.href = `/messages/new?shareType=post&shareId=${post.id}`; }}>Send in a message</MenuBtn>
                {me.role === "admin" && <MenuBtn icon={<Pin size={15} />} onClick={() => start(() => togglePin(post.id))}>{post.pinned ? "Unpin" : "Pin to top"}</MenuBtn>}
                {(me.id === post.authorId || me.role === "admin") ? (
                  <MenuBtn icon={<Trash2 size={15} />} danger onClick={() => { if (confirm("Remove this post?")) start(() => deletePost(post.id)); setMenu(false); }}>Remove post</MenuBtn>
                ) : (
                  <MenuBtn icon={<Flag size={15} />} onClick={() => { const r = prompt("What’s wrong with this post?"); setMenu(false); if (r) start(async () => say(await report("post", post.id, r))); }}>Report</MenuBtn>
                )}
              </div>
            )}
          </div>
        </header>
        <Link href={`/community/post/${post.id}`} className="block">
          <p className={`mt-3 whitespace-pre-line text-[15px] leading-relaxed ${compact ? "line-clamp-3" : ""}`}>{post.body}</p>
        </Link>
        {shared && (
          <Link href={`/community/post/${shared.id}`} className="mt-3 block rounded-xl border border-black/10 p-3 hover:bg-mist">
            <p className="text-sm font-medium">{shared.authorName} <span className="muted font-normal">· {timeAgo(shared.createdAt)}</span></p>
            <p className="mt-1 line-clamp-3 text-sm">{shared.body}</p>
            {shared.imageUrl && <SafeImg src={shared.imageUrl} alt="" className="mt-2 max-h-48 w-full rounded-lg object-cover" />}
          </Link>
        )}
      </div>
      {post.imageUrl && !compact && <Link href={`/community/post/${post.id}`}><SafeImg src={post.imageUrl} alt={`Photo shared by ${post.authorName}`} className="max-h-[480px] w-full object-cover" /></Link>}
      <footer className="flex items-center gap-1 border-t border-black/5 px-3 py-1.5 text-sm">
        <button className={`btn-ghost ${liked ? "!text-red-500" : ""}`} aria-pressed={liked} onClick={() => { setLiked(!liked); setLikes(likes + (liked ? -1 : 1)); start(() => toggleLike(post.id)); }}>
          <Heart size={18} fill={liked ? "currentColor" : "none"} /> {likes}
        </button>
        <Link href={`/community/post/${post.id}#comments`} className="btn-ghost"><MessageCircle size={18} /> {post.comments}</Link>
        <button className="btn-ghost" onClick={() => setSharing(!sharing)}><Share2 size={18} /> Share</button>
        <button className={`btn-ghost ml-auto ${saved ? "!text-forest" : ""}`} aria-pressed={saved} aria-label={saved ? "Unsave" : "Save"} onClick={() => { setSaved(!saved); start(() => toggleSave(post.id)); say(saved ? "Removed from saved" : "Saved to your profile"); }}>
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </footer>
      {sharing && (
        <div className="flex gap-2 border-t border-black/5 p-3">
          <input className="input" placeholder="Add a note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn-primary" onClick={() => start(async () => { const e = await sharePost(post.id, note); if (e) say(e); else { setSharing(false); setNote(""); say("Shared to the feed"); } })}>Share to feed</button>
        </div>
      )}
      {flash && <p className="border-t border-black/5 bg-forest-light px-5 py-2 text-sm text-forest" role="status">{flash}</p>}
    </article>
  );
}

function MenuBtn({ children, icon, onClick, danger }: { children: React.ReactNode; icon: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return <button onClick={onClick} className={`flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-mist ${danger ? "text-red-600" : ""}`}>{icon}{children}</button>;
}
