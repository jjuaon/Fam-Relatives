import { LoadingRegion, Sk } from "@/components/Skeleton";

// Settings: title, tabs, filter box, a 10-row table and the pager.
export default function Loading() {
  return (
    <LoadingRegion className="flex flex-col gap-5">
      <Sk className="h-8 w-32" />
      <div className="flex gap-2">
        <Sk className="h-11 w-36 !rounded-xl" />
        <Sk className="h-11 w-28 !rounded-xl" />
      </div>
      <Sk className="h-44 w-full !rounded-2xl sm:h-52" />
      <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-sky/30">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-sky/20 px-3 py-2.5 last:border-0">
            <Sk className="size-10 shrink-0 !rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Sk className="h-4 w-28" />
              <Sk className="h-3 w-44 max-w-full" />
            </div>
            <Sk className="hidden h-4 w-20 sm:block" />
            <Sk className="hidden h-4 w-12 sm:block" />
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-3">
        <Sk className="h-11 w-28 !rounded-xl" />
        <Sk className="h-11 w-24 !rounded-xl" />
        <Sk className="h-11 w-28 !rounded-xl" />
      </div>
    </LoadingRegion>
  );
}
