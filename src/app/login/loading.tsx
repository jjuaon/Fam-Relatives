import { LoadingRegion, Sk } from "@/components/Skeleton";

export default function Loading() {
  return (
    <LoadingRegion className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-12">
      <Sk className="h-8 w-56" />
      <Sk className="h-5 w-72 max-w-full" />
      <Sk className="h-[60px] w-full !rounded-2xl" />
      <Sk className="h-[60px] w-full !rounded-2xl" />
    </LoadingRegion>
  );
}
