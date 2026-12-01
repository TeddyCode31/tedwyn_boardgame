import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentsLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16">
      <Skeleton className="bg-felt-raised h-3 w-24" />
      <Skeleton className="bg-felt-raised mt-4 h-12 w-80 max-w-full" />
      <Skeleton className="bg-felt-raised mt-4 h-4 w-64" />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="border-felt-line/60 bg-felt-raised/40 rounded-[3px] border p-5"
          >
            <Skeleton className="bg-felt-raised h-3 w-32" />
            <Skeleton className="bg-felt-raised mt-3 h-6 w-2/3" />
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((cell) => (
                <Skeleton key={cell} className="bg-felt-raised h-14 w-full" />
              ))}
            </div>
            <Skeleton className="bg-felt-raised mt-4 h-1.5 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
