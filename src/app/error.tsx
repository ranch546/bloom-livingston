"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="card mx-auto max-w-md p-10 text-center"><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="muted mt-1">Please try again. If it keeps happening, let an admin know.</p><button onClick={reset} className="btn-primary mt-6">Try again</button></div>;
}
