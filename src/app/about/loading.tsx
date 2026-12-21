import { LoadingRegion, Sk } from "@/components/Skeleton";

// About page: title + intro, then a few cards and lists.
export default function Loading() {
  return (
    <LoadingRegion className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-3">
        <Sk className="h-9 w-64 max-w-full" />
        <Sk className="h-5 w-full" />
        <Sk className="h-5 w-4/5" />
      </div>
      <div className="flex flex-col gap-3">
        <Sk className="h-6 w-40" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Sk key={i} className="h-24 w-full !rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Sk className="h-6 w-40" />
        <Sk className="h-48 w-full !rounded-2xl" />
      </div>
    </LoadingRegion>
  );
}
