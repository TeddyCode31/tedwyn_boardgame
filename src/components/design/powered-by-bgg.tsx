import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type PoweredByBggProps = {
  className?: string;
  /** Optional caption displayed under the badge. */
  withCaption?: boolean;
};

export function PoweredByBgg({ className, withCaption = false }: PoweredByBggProps) {
  return (
    <div className={cn("flex flex-col items-start gap-2", className)}>
      <Link
        href="https://boardgamegeek.com"
        target="_blank"
        rel="noopener noreferrer"
        className="focus-visible:outline-brass-light inline-flex rounded-full transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4"
        aria-label="Powered by BoardGameGeek (new tab)"
      >
        <Image
          src="/powered-by-bgg.svg"
          alt="Powered by BoardGameGeek"
          width={208}
          height={44}
          className="h-9 w-auto"
        />
      </Link>
      {withCaption ? (
        <p className="text-paper/60 max-w-xs text-xs leading-relaxed">
          Game data provided by BoardGameGeek, used without modification for
          non-commercial purposes.
        </p>
      ) : null}
    </div>
  );
}
