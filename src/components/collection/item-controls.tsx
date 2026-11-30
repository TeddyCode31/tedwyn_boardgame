"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCollectionItem, updateCollectionItem } from "@/app/collection/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DURATION_DESCRIPTIONS,
  DURATION_LABELS,
  GAME_DURATIONS,
  type GameDuration,
} from "@/lib/collection/types";

export function DurationSelect({
  itemId,
  value,
}: {
  itemId: string;
  value: GameDuration | null;
}) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleChange(next: string) {
    setPending(true);
    const duration = next === "none" ? null : (next as GameDuration);
    const result = await updateCollectionItem(itemId, { duration });
    setPending(false);

    if (result.ok) {
      toast.success("Durée enregistrée.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={value ?? "none"} onValueChange={handleChange} disabled={pending}>
        <SelectTrigger className="bg-paper h-9 w-full min-w-40 sm:w-56">
          <SelectValue placeholder="Durée non précisée" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Non précisée</SelectItem>
          {GAME_DURATIONS.map((duration) => (
            <SelectItem key={duration} value={duration}>
              {DURATION_LABELS[duration]} — {DURATION_DESCRIPTIONS[duration]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pending ? (
        <Loader2 className="text-ink-faint size-4 animate-spin" aria-hidden="true" />
      ) : null}
    </div>
  );
}

export function NotesEditor({ itemId, notes }: { itemId: string; notes: string | null }) {
  const [value, setValue] = useState(notes ?? "");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const dirty = value !== (notes ?? "");

  async function handleSave() {
    setPending(true);
    const result = await updateCollectionItem(itemId, { notes: value });
    setPending(false);

    if (result.ok) {
      toast.success("Notes enregistrées.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={3}
        maxLength={2000}
        placeholder="Une variante maison, un souvenir de partie…"
        className="bg-paper"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="label-mono text-ink-faint text-[0.55rem]">
          {value.length} / 2000
        </span>
        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          disabled={!dirty || pending}
          className="gap-1.5"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-3.5" aria-hidden="true" />
          )}
          Enregistrer
        </Button>
      </div>
    </div>
  );
}

export function DeleteItemButton({
  itemId,
  itemName,
}: {
  itemId: string;
  itemName: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setPending(true);
    const result = await deleteCollectionItem(itemId);
    setPending(false);

    if (result.ok) {
      toast.success("Jeu retiré de la collection.");
      setOpen(false);
      router.push("/collection");
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Trash2 className="size-3.5" aria-hidden="true" />
          Retirer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Retirer « {itemName} » ?</DialogTitle>
          <DialogDescription>
            Le jeu quittera votre collection et ne sera plus proposé pour vos matchs. Les
            matchs déjà enregistrés restent lisibles.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Annuler
          </Button>
          <Button
            onClick={handleDelete}
            disabled={pending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Retirer le jeu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
