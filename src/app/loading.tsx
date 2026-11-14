import { Skeleton, ProductCardSkeleton } from "@/components/ui/Skeleton";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-stone-50 pb-20">
      {/* Top Banner Skeleton */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 space-y-6">
        <Skeleton className="h-64 sm:h-80 w-full rounded-[18px]" />

        {/* Categories Bar Skeleton */}
        <div className="flex items-center gap-3 overflow-hidden py-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-32 rounded-xl shrink-0" />
          ))}
        </div>

        {/* Product Cards Grid Skeleton */}
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-52 rounded-lg" />
            <Skeleton className="h-5 w-24 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


