"use client";

import { useState } from "react";
import Link from "next/link";
import { ActionForm, Submit, type FormState } from "@/components/action-form";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function WelcomeGate({
  loginAction,
  registerAction,
  next = "/",
  zip,
  start = "login",
}: {
  loginAction: Action;
  registerAction: Action;
  next?: string;
  zip: string;
  start?: "login" | "join";
}) {
  const [mode, setMode] = useState<"login" | "join">(start);
  const tab = (id: "login" | "join", label: string) => (
    <button
      type="button"
      onClick={() => setMode(id)}
      className={`flex-1 rounded-full border px-3 py-2 text-sm font-semibold text-[#1C2433] ${mode === id ? "border-[#6A8498] bg-[#83A0B6]" : "border-[#83A0B6] bg-white hover:bg-[#E9EEF2]"}`}
      aria-pressed={mode === id}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="mb-5 flex gap-2" role="tablist" aria-label="Log in or sign up">
        {tab("login", "Log in")}
        {tab("join", "Sign up")}
      </div>
      {mode === "login" ? (
        <ActionForm action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="login-email">Email</label>
            <input className="input" id="login-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <div className="flex justify-between">
              <label className="label" htmlFor="login-password">Password</label>
              <Link href="/forgot" className="text-sm link">Forgot password?</Link>
            </div>
            <input className="input" id="login-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <Submit className="btn-primary w-full !py-3" pendingText="Logging in…">Log in</Submit>
        </ActionForm>
      ) : (
        <ActionForm action={registerAction} className="space-y-4">
          {next !== "/" ? <input type="hidden" name="next" value={next} /> : null}
          <div>
            <label className="label" htmlFor="join-name">Full name</label>
            <input className="input" id="join-name" name="name" autoComplete="name" required maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="join-email">Email</label>
            <input className="input" id="join-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <label className="label" htmlFor="join-street">Street address</label>
            <input className="input" id="join-street" name="street" autoComplete="street-address" required minLength={5} placeholder="Kept private. Used only for the residency check." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="join-block">Block number</label>
              <input className="input" id="join-block" name="block" inputMode="numeric" required placeholder="12" />
            </div>
            <div>
              <label className="label" htmlFor="join-zip">ZIP</label>
              <input className="input" id="join-zip" name="zip" inputMode="numeric" required defaultValue={zip} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="join-password">Password</label>
            <input className="input" id="join-password" name="password" type="password" autoComplete="new-password" minLength={10} required />
            <p className="muted mt-1 text-xs">At least 10 characters, with a letter and a number.</p>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="agree" className="mt-1 accent-black" required />
            <span>I’ll keep it useful and kind, and I agree to the <Link href="/standards" className="underline">community standards</Link>.</span>
          </label>
          <Submit className="btn-primary w-full !py-3" pendingText="Creating account…">Create account</Submit>
        </ActionForm>
      )}
    </div>
  );
}
