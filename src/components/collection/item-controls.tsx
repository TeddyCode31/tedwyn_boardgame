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
import { Textarea } from "@/components/ui/textarea";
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
      toast.success("Notes saved.");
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
        placeholder="A house variant, a memory from a game…"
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
          Save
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
      toast.success("Game removed from the collection.");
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
          Remove
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Remove “{itemName}”?</DialogTitle>
          <DialogDescription>
            The game will leave your collection and will no longer be offered for your
            matches. Matches already recorded remain readable.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            disabled={pending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Remove game
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
