import Link from "next/link";
import { PaperCard } from "@/components/design/paper-card";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-20 pb-24 sm:px-6">
      <p className="label-mono text-brass-light/80">Error 404</p>
      <h1 className="font-display text-paper mt-3 text-4xl font-semibold">
        This card has vanished from the notebook
      </h1>
      <PaperCard tilt="right" paperclip className="mt-8 px-6 py-8">
        <p className="text-ink-soft text-sm leading-relaxed">
          The requested page does not exist, or the card has been removed from your
          collection. Head back home to carry on playing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="btn-brass-solid">
            Back to home
          </Link>
          <Link href="/collection" className="btn-brass">
            My collection
          </Link>
        </div>
      </PaperCard>
    </div>
  );
}
