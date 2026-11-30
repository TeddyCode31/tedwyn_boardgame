"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Brand } from "@/components/design/brand";
import { SiteNav } from "@/components/layout/site-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

export type HeaderProfile = {
  displayName: string;
  email: string | null;
};

export function SiteHeader({ profile }: { profile: HeaderProfile | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="border-felt-line/70 bg-felt-deep/90 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />

        <SiteNav className="hidden md:flex" />

        <div className="flex items-center gap-2">
          {profile ? (
            <div className="hidden sm:block">
              <UserMenu displayName={profile.displayName} email={profile.email} />
            </div>
          ) : (
            <Link
              href="/login"
              className="btn-brass-solid hidden text-[0.65rem] sm:inline-flex"
            >
              Se connecter
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="border-brass/50 text-brass-light hover:bg-brass/15 focus-visible:outline-brass-light grid size-10 place-items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div
        id="menu-mobile"
        className={cn(
          "border-felt-line/60 bg-felt-deep/95 overflow-hidden border-t transition-[max-height,opacity] duration-300 md:hidden",
          mobileOpen ? "max-h-[28rem] opacity-100" : "max-h-0 opacity-0",
        )}
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
          <SiteNav orientation="vertical" onNavigate={closeMobile} />

          {profile ? (
            <div className="border-felt-line/60 mt-3 flex items-center justify-between gap-3 border-t pt-3">
              <span className="label-mono text-paper/70 truncate text-[0.6rem]">
                {profile.displayName}
              </span>
              <UserMenu displayName={profile.displayName} email={profile.email} />
            </div>
          ) : (
            <Link
              href="/login"
              onClick={closeMobile}
              className="btn-brass-solid mt-3 w-full"
            >
              Se connecter
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
