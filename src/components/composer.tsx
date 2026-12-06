"use client";
import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { Avatar } from "./ui";
import { createPost } from "@/app/actions/community";
import { POST_CATEGORIES, ANNOUNCEMENT_TYPES, postCategoryLabel } from "@/lib/constants";

export function Composer({ me, open: initialOpen = false }: { me: { name: string; avatarUrl: string | null; role: string }; open?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [preview, setPreview] = useState<string | null>(null);
  const [announce, setAnnounce] = useState(false);
  if (!open) return (
    <button onClick={() => setOpen(true)} className="card flex w-full items-center gap-3 p-4 text-left">
      <Avatar name={me.name} src={me.avatarUrl} />
      <span className="input !rounded-full text-charcoal/50">Share something with your neighbors…</span>
    </button>
  );
  return (
    <ActionForm action={createPost} resetOnSuccess className="card p-4">
      <div className="flex gap-3">
        <Avatar name={me.name} src={me.avatarUrl} />
        <textarea name="body" required maxLength={4000} rows={4} autoFocus className="input resize-none" placeholder="Ask a question, share news, or give a shout-out…" />
      </div>
      {preview && (
        <div className="relative mt-3 ml-[52px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Selected" className="max-h-64 rounded-xl object-cover" />
          <button type="button" aria-label="Remove photo" className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white" onClick={() => { setPreview(null); const i = document.getElementById("post-image") as HTMLInputElement; if (i) i.value = ""; }}><X size={14} /></button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 md:ml-[52px]">
        <select name="category" className="input !w-auto !py-2 text-sm" defaultValue="General Discussion" aria-label="Category">
          {POST_CATEGORIES.map((c) => <option key={c} value={c}>{postCategoryLabel(c)}</option>)}
        </select>
        <label className="btn-secondary cursor-pointer">
          <ImagePlus size={16} /> Photo
          <input id="post-image" type="file" name="image" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); }} />
        </label>
        {me.role === "admin" && (
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="announce" className="accent-forest" onChange={(e) => setAnnounce(e.target.checked)} /> Announcement</label>
        )}
        {announce && (
          <>
            <select name="announcementType" className="input !w-auto !py-2 text-sm" aria-label="Announcement type">{ANNOUNCEMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="pin" className="accent-forest" defaultChecked /> Pin</label>
          </>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <Submit pendingText="Posting…">Post</Submit>
        </div>
      </div>
    </ActionForm>
  );
}
