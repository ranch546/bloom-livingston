"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Paperclip, SendHorizontal, CheckCheck, Check, FileText } from "lucide-react";
import { Avatar } from "./ui";
import { SafeImg } from "./safe-img";
import { ActionForm, Submit } from "./action-form";
import { sendMessage } from "@/app/actions/messages";
import type { Msg } from "@/lib/messages";

export function ChatThread({ conversationId, meId, initial, isGroup }: { conversationId: number; meId: number; initial: Msg[]; isGroup: boolean }) {
  const [msgs, setMsgs] = useState(initial);
  const [file, setFile] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const refresh = useCallback(async () => {
    const r = await fetch(`/api/messages/${conversationId}?after=0`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) setMsgs(await r.json());
  }, [conversationId]);
  useEffect(() => {
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => {
          const mine = m.senderId === meId;
          const showName = isGroup && !mine && msgs[i - 1]?.senderId !== m.senderId;
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
              {!mine && <Avatar name={m.senderName} src={m.senderAvatar} size={28} />}
              <div className={`max-w-[78%] ${mine ? "items-end" : ""} flex flex-col`}>
                {showName && <span className="muted mb-0.5 ml-2 text-xs">{m.senderName}</span>}
                {m.body && <p className={`whitespace-pre-line rounded-2xl px-3.5 py-2 text-[15px] ${mine ? "rounded-br-md bg-forest text-white" : "rounded-bl-md bg-mist"}`}>{m.body}</p>}
                {m.attachmentUrl && (m.attachmentName?.toLowerCase().endsWith(".pdf")
                  ? <a href={m.attachmentUrl} target="_blank" className="mt-1 flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2 text-sm"><FileText size={16} /> {m.attachmentName}</a>
                  : <a href={m.attachmentUrl} target="_blank"><SafeImg src={m.attachmentUrl} alt={m.attachmentName ?? "Attachment"} className="mt-1 max-h-60 rounded-xl" /></a>)}
                {m.share && (
                  <Link href={m.share.href} className="mt-1 flex w-64 gap-2 overflow-hidden rounded-xl border border-black/10 bg-white p-2 hover:bg-mist">
                    <SafeImg src={m.share.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0"><p className="line-clamp-2 text-sm font-medium">{m.share.title}</p><p className="muted truncate text-xs">{m.share.subtitle}</p></div>
                  </Link>
                )}
                {m.sharedType && !m.share && <p className="muted mt-1 text-xs italic">Shared item is no longer available</p>}
                <span className="muted mt-0.5 flex items-center gap-1 px-1 text-[11px]">
                  {new Date(m.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  {mine && (m.readByAll ? <CheckCheck size={13} className="text-forest" aria-label="Read" /> : <Check size={13} aria-label="Sent" />)}
                </span>
              </div>
            </div>
          );
        })}
        {!msgs.length && <p className="muted py-10 text-center text-sm">No messages yet. Say hello!</p>}
        <div ref={end} />
      </div>
      <ActionForm action={sendMessage} resetOnSuccess hideOk onSuccess={() => { setFile(null); refresh(); }} className="border-t border-black/5 p-3">
        <input type="hidden" name="conversationId" value={conversationId} />
        {file && <p className="muted mb-2 text-xs">Attaching: {file} <button type="button" className="link" onClick={() => { setFile(null); (document.getElementById("att") as HTMLInputElement).value = ""; }}>remove</button></p>}
        <div className="flex items-center gap-2">
          <label className="btn-ghost !p-2.5 cursor-pointer" aria-label="Attach a photo or PDF"><Paperclip size={18} />
            <input id="att" type="file" name="attachment" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
          </label>
          <input name="body" className="input !rounded-full" placeholder="Message" autoComplete="off" maxLength={4000} />
          <Submit className="btn-primary !p-2.5" ><SendHorizontal size={18} /></Submit>
        </div>
      </ActionForm>
    </>
  );
}
