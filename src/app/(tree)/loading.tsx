import { LoadingRegion, Sk } from "@/components/Skeleton";

// The full family tree is the home page: a search pill, a few columns of cards, zoom buttons.
export default function Loading() {
  const column = (n: number, extra = "") => (
    <div className={`flex shrink-0 flex-col gap-6 ${extra}`}>
      {Array.from({ length: n }, (_, i) => (
        <Sk key={i} className="h-[68px] w-[208px] !rounded-2xl" />
      ))}
    </div>
  );
  return (
    <LoadingRegion className="relative h-[calc(100dvh-var(--header-h))] w-full overflow-hidden">
      <Sk className="absolute left-3 top-3 h-12 w-[min(20rem,calc(100%-1.5rem))] !rounded-full" />
      <div className="absolute inset-0 flex items-center gap-20 overflow-hidden px-6 pt-10">
        {column(2)}
        {column(3)}
        {column(4)}
        {column(2, "hidden lg:flex")}
      </div>
      <div className="absolute bottom-4 left-3 flex flex-col gap-1">
        <Sk className="size-9" />
        <Sk className="size-9" />
      </div>
    </LoadingRegion>
  );
}
