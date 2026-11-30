import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentsLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
      <Skeleton className="h-3 w-24 bg-felt-raised" />
      <Skeleton className="mt-4 h-12 w-80 max-w-full bg-felt-raised" />
      <Skeleton className="mt-4 h-4 w-64 bg-felt-raised" />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="rounded-[3px] border border-felt-line/60 bg-felt-raised/40 p-5"
          >
            <Skeleton className="h-3 w-32 bg-felt-raised" />
            <Skeleton className="mt-3 h-6 w-2/3 bg-felt-raised" />
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((cell) => (
                <Skeleton key={cell} className="h-14 w-full bg-felt-raised" />
              ))}
            </div>
            <Skeleton className="mt-4 h-1.5 w-full bg-felt-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}
