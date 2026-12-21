import { getDict } from "@/lib/i18n";

/** One grey block of a loading skeleton. Hidden from screen readers (LoadingRegion announces it). */
export function Sk({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-lg bg-sky/25 motion-safe:animate-pulse ${className}`} />;
}

/** Wraps a skeleton: announces "Loading…" once instead of reading every placeholder. */
export async function LoadingRegion({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const { t } = await getDict();
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{t.loading}</span>
      {children}
    </div>
  );
}

/** Stand-in for the navbar while it loads (same height, so nothing jumps). */
export function HeaderSkeleton() {
  return (
    <div aria-hidden className="sticky top-0 z-20 h-[var(--header-h)] border-b border-sky/30 bg-cream/70">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-3 px-3 sm:px-4">
        <Sk className="size-9 !rounded-xl" />
        <Sk className="hidden h-5 w-36 md:block" />
        <Sk className="ml-auto size-11 !rounded-xl sm:hidden" />
        <div className="ml-6 hidden gap-3 sm:flex">
          <Sk className="h-5 w-28" />
          <Sk className="h-5 w-24" />
        </div>
        <div className="ml-auto hidden gap-2 sm:flex">
          <Sk className="h-11 w-11 !rounded-xl" />
          <Sk className="h-11 w-28 !rounded-xl" />
        </div>
      </div>
    </div>
  );
}
