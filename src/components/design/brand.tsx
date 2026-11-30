import Link from "next/link";
import { cn } from "@/lib/utils";

export function MeepleMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-6", className)}
      fill="currentColor"
    >
      <circle cx="12" cy="4.6" r="3" />
      <path d="M12 8.2c-1.6 0-3 .9-3.7 2.3L6.2 13c-.6 1.2 0 2.7 1.3 3.1.8.3 1.7 0 2.2-.6l.9-1v6.1c0 .8.6 1.4 1.4 1.4s1.4-.6 1.4-1.4v-6.1l.9 1c.5.6 1.4.9 2.2.6 1.3-.4 1.9-1.9 1.3-3.1l-2.1-2.5A4.2 4.2 0 0 0 12 8.2Z" />
    </svg>
  );
}

export function Brand({
  className,
  showTagline = true,
}: {
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn(
        "group focus-visible:outline-brass-light inline-flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4",
        className,
      )}
      aria-label="MeepleTable — accueil"
    >
      <span className="border-brass/60 bg-brass/10 text-brass-light group-hover:bg-brass/20 relative grid size-10 place-items-center rounded-full border transition-colors">
        <MeepleMark className="size-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-paper text-xl font-semibold tracking-tight">
          MeepleTable
        </span>
        {showTagline ? (
          <span className="label-mono text-brass-light/75 mt-1.5 text-[0.55rem]">
            Carnet de parties
          </span>
        ) : null}
      </span>
    </Link>
  );
}
