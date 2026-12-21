import { LoadingRegion, Sk } from "@/components/Skeleton";

// Add / edit a person: back link, title and a form.
export default function Loading() {
  return (
    <LoadingRegion className="flex flex-col gap-5">
      <Sk className="h-5 w-32" />
      <Sk className="h-7 w-56" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <Sk className="h-4 w-20" />
            <Sk className="h-11 w-full" />
          </div>
        ))}
      </div>
      <Sk className="h-11 w-32 !rounded-xl" />
    </LoadingRegion>
  );
}
