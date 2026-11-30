"use client";

import Link from "next/link";
import { ChevronDown, Library, LogOut, Trophy } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "M"
  );
}

export function UserMenu({
  displayName,
  email,
}: {
  displayName: string;
  email: string | null;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="border-brass/40 hover:bg-brass/10 focus-visible:outline-brass-light flex items-center gap-2 rounded-full border py-1 pr-2 pl-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label={`Menu de ${displayName}`}
        >
          <span className="bg-brass text-ink grid size-8 place-items-center rounded-full font-mono text-[0.7rem] font-bold">
            {initialsOf(displayName)}
          </span>
          <span className="label-mono text-paper/80 hidden max-w-28 truncate text-[0.6rem] sm:inline">
            {displayName}
          </span>
          <ChevronDown className="text-brass-light/70 size-3.5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-ink truncate text-sm font-semibold">{displayName}</span>
          {email ? (
            <span className="text-ink-faint truncate text-xs font-normal">{email}</span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/collection" className="cursor-pointer">
            <Library className="size-4" aria-hidden="true" />
            Ma collection
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/tournaments" className="cursor-pointer">
            <Trophy className="size-4" aria-hidden="true" />
            Mes tournois
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild variant="destructive">
            <button type="submit" className="w-full cursor-pointer">
              <LogOut className="size-4" aria-hidden="true" />
              Se déconnecter
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
