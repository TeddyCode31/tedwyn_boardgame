import { Skeleton } from "@/components/ui/skeleton";

export default function CollectionLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
      <Skeleton className="bg-felt-raised h-3 w-24" />
      <Skeleton className="bg-felt-raised mt-4 h-12 w-64" />
      <Skeleton className="bg-felt-raised mt-4 h-4 w-72" />
      <Skeleton className="bg-felt-raised mt-8 h-48 w-full rounded-[3px]" />
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="bg-felt-raised aspect-[4/3] w-full rounded-[3px]" />
            <Skeleton className="bg-felt-raised h-4 w-2/3" />
            <Skeleton className="bg-felt-raised h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
