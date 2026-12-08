import { Skeleton, SkeletonCard } from "@/components/ui/feedback";

export default function AppLoading() {
  return (
    <div className="px-page flex flex-col gap-6 py-8" aria-busy="true">
      <div role="status" aria-label="Loading" className="flex flex-col gap-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
