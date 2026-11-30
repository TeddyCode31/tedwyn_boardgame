import Link from "next/link";
import { Brand } from "@/components/design/brand";
import { PoweredByBgg } from "@/components/design/powered-by-bgg";
import { NAV_ITEMS } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="border-felt-line/70 bg-felt-deep/70 mt-20 border-t">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1.2fr]">
        <div className="space-y-4">
          <Brand />
          <p className="text-paper/65 max-w-xs text-sm leading-relaxed">
            La collection, les tournois et les statistiques de vos parties de jeux de
            société, réunis dans un carnet de fiches bristol.
          </p>
        </div>

        <nav aria-label="Liens de pied de page" className="space-y-3">
          <p className="label-mono text-brass-light/70">Navigation</p>
          <ul className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-paper/70 hover:text-paper focus-visible:outline-brass-light text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/login"
                className="text-paper/70 hover:text-paper focus-visible:outline-brass-light text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Se connecter
              </Link>
            </li>
          </ul>
        </nav>

        <div className="space-y-4">
          <p className="label-mono text-brass-light/70">Source des données</p>
          <PoweredByBgg withCaption />
        </div>
      </div>

      <div className="border-felt-line/60 border-t">
        <div className="text-paper/50 mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>MeepleTable — usage non commercial.</p>
          <p className="label-mono text-paper/40 text-[0.6rem]">
            Fiches bristol · feutre · laiton
          </p>
        </div>
      </div>
    </footer>
  );
}
