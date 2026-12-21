import { LoadingRegion, Sk } from "@/components/Skeleton";

// Compare page: title, two pickers, the headline box and a table.
export default function Loading() {
  return (
    <LoadingRegion className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-col gap-2">
        <Sk className="h-8 w-64 max-w-full" />
        <Sk className="h-5 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-1 flex-col gap-1.5">
            <Sk className="h-4 w-16" />
            <Sk className="h-12 w-full !rounded-2xl" />
          </div>
        ))}
      </div>
      <Sk className="h-24 w-full !rounded-2xl" />
      <div className="flex flex-col gap-2">
        <Sk className="h-5 w-56" />
        <div className="flex flex-col gap-2 rounded-2xl bg-white/60 p-2 ring-1 ring-sky/30">
          {Array.from({ length: 4 }, (_, i) => (
            <Sk key={i} className="h-14 w-full !rounded-xl" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
