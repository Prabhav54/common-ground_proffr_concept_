import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-page px-4 text-center">
      <Wordmark />
      <h1 className="mt-6 font-display text-[44px] leading-none">Nothing here</h1>
      <p className="max-w-sm text-[14px] text-muted">That page doesn&apos;t exist, or the founder is no longer in the database.</p>
      <Link href="/discover" className="press mt-2 rounded-md bg-accent px-4 py-2 text-[13px] font-semibold text-accent-ink hover:bg-accent-hover">Back to People</Link>
    </div>
  );
}
