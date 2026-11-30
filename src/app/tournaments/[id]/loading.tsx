import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Skeleton className="h-3 w-28 bg-felt-raised" />
      <Skeleton className="mt-5 h-12 w-96 max-w-full bg-felt-raised" />
      <Skeleton className="mt-4 h-4 w-72 bg-felt-raised" />
      <Skeleton className="mt-6 h-2 w-full bg-felt-raised" />

      <div className="mt-8 space-y-6">
        <div className="rounded-[3px] bg-paper p-5">
          <Skeleton className="h-5 w-40 bg-paper-shade" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-10 w-full bg-paper-shade" />
            ))}
          </div>
        </div>
        <div className="rounded-[3px] bg-paper p-5">
          <Skeleton className="h-5 w-48 bg-paper-shade" />
          <Skeleton className="mt-4 h-32 w-full bg-paper-shade" />
        </div>
      </div>
    </div>
  );
}
