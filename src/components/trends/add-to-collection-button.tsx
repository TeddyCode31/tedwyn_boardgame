"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { addBggGameToCollection } from "@/app/collection/actions";
import { cn } from "@/lib/utils";

export function AddToCollectionButton({
  bggId,
  gameName,
  authenticated,
  compact,
}: {
  bggId: number;
  gameName: string;
  authenticated: boolean;
  compact?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState(false);
  const router = useRouter();

  async function handleAdd() {
    if (!authenticated) {
      router.push("/login");
      return;
    }

    setPending(true);
    const result = await addBggGameToCollection(bggId);
    setPending(false);

    if (result.ok) {
      setAdded(true);
      toast.success(`« ${gameName} » ajouté à votre collection.`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={pending || added}
      aria-label={`Ajouter ${gameName} à ma collection`}
      className={cn(
        "focus-visible:outline-brass-dark inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-70",
        added
          ? "border-player-7/40 bg-player-7/10 text-player-7-ink"
          : "border-brass-dark/30 bg-paper text-brass-dark hover:bg-brass/10",
        compact && "px-2 py-0.5 text-[0.6rem]",
      )}
    >
      {pending ? (
        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
      ) : added ? (
        <Check className="size-3" aria-hidden="true" />
      ) : (
        <Plus className="size-3" aria-hidden="true" />
      )}
      {added ? "Ajouté" : compact ? "Ajouter" : "Ajouter à ma collection"}
    </button>
  );
}
