"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { PaperCard } from "@/components/design/paper-card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MeepleTable] Erreur d'affichage :", error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-20 pb-24 sm:px-6">
      <p className="label-mono text-brass-light/80">Accroc sur la nappe</p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-paper">
        Une fiche est tombée du carnet
      </h1>
      <PaperCard tilt="left" paperclip className="mt-8 px-6 py-8">
        <p className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          Une erreur inattendue empêche l&apos;affichage de cette page. Vos données
          n&apos;ont pas été modifiées.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn-brass-solid gap-2">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Réessayer
          </button>
          <Link href="/" className="btn-brass">
            Retour à l&apos;accueil
          </Link>
        </div>
      </PaperCard>
    </div>
  );
}
