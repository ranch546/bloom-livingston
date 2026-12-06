import Link from "next/link";
export default function NotFound() {
  return <div className="card mx-auto max-w-md p-10 text-center"><p className="text-5xl">🏡</p><h1 className="mt-3 text-2xl font-semibold">We couldn’t find that page</h1><p className="muted mt-1">It may have been removed, or you may not have access.</p><Link href="/" className="btn-primary mt-6">Back home</Link></div>;
}
