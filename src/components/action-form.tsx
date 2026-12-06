"use client";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

export type FormState = { error?: string; ok?: string; fieldErrors?: Record<string, string> } | undefined;
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function ActionForm({ action, children, className = "", resetOnSuccess = false, encType, hideOk = false, onSuccess }: { action: Action; children: ReactNode; className?: string; resetOnSuccess?: boolean; encType?: string; hideOk?: boolean; onSuccess?: () => void }) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) { if (resetOnSuccess) ref.current?.reset(); onSuccess?.(); } }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form ref={ref} action={formAction} className={className} encType={encType}>
      {children}
      {state?.error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && !hideOk && <p role="status" className="mt-3 rounded-xl bg-forest-light px-3 py-2 text-sm text-forest">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", pendingText }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending && <Loader2 size={16} className="animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function ConfirmSubmit({ children, className = "btn-secondary", message }: { children: ReactNode; className?: string; message: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {pending && <Loader2 size={16} className="animate-spin" />}{children}
    </button>
  );
}
