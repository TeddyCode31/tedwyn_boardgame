import Link from "next/link";
import { PaperCard } from "@/components/design/paper-card";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-20 pb-24 sm:px-6">
      <p className="label-mono text-brass-light/80">Erreur 404</p>
      <h1 className="font-display text-paper mt-3 text-4xl font-semibold">
        Cette fiche a disparu du carnet
      </h1>
      <PaperCard tilt="right" paperclip className="mt-8 px-6 py-8">
        <p className="text-ink-soft text-sm leading-relaxed">
          La page demandée n&apos;existe pas, ou la fiche a été retirée de votre
          collection. Retournez à l&apos;accueil pour reprendre la partie.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="btn-brass-solid">
            Retour à l&apos;accueil
          </Link>
          <Link href="/collection" className="btn-brass">
            Ma collection
          </Link>
        </div>
      </PaperCard>
    </div>
  );
}
