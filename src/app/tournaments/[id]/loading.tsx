import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Skeleton className="bg-felt-raised h-3 w-28" />
      <Skeleton className="bg-felt-raised mt-5 h-12 w-96 max-w-full" />
      <Skeleton className="bg-felt-raised mt-4 h-4 w-72" />
      <Skeleton className="bg-felt-raised mt-6 h-2 w-full" />

      <div className="mt-8 space-y-6">
        <div className="bg-paper rounded-[3px] p-5">
          <Skeleton className="bg-paper-shade h-5 w-40" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="bg-paper-shade h-10 w-full" />
            ))}
          </div>
        </div>
        <div className="bg-paper rounded-[3px] p-5">
          <Skeleton className="bg-paper-shade h-5 w-48" />
          <Skeleton className="bg-paper-shade mt-4 h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
