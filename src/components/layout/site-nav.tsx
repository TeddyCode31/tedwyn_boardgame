"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath, NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function SiteNav({
  className,
  orientation = "horizontal",
  onNavigate,
}: {
  className?: string;
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        orientation === "horizontal"
          ? "flex items-center gap-1"
          : "flex flex-col items-stretch gap-1",
        className,
      )}
    >
      {NAV_ITEMS.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "label-mono focus-visible:outline-brass-light relative rounded-sm px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
              orientation === "vertical" && "px-2 py-3 text-sm",
              active ? "text-brass-light" : "text-paper/70 hover:text-paper",
            )}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={cn(
                "bg-brass-light absolute inset-x-3 -bottom-0.5 h-px transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}
