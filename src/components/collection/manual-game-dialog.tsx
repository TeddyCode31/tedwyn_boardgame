"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { addManualGame } from "@/app/collection/actions";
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DURATION_DESCRIPTIONS,
  GAME_DURATIONS,
  DURATION_LABELS,
} from "@/lib/collection/types";

const manualGameSchema = z.object({
  name: z.string().trim().min(1, "Le nom du jeu est obligatoire.").max(140),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) => value === "" || /^https?:\/\/\S+$/i.test(value),
      "L'adresse doit commencer par http:// ou https://.",
    )
    .optional(),
  duration: z.enum(["none", "fast", "mid", "big"]),
  notes: z.string().trim().max(2000).optional(),
});

type ManualGameValues = z.infer<typeof manualGameSchema>;

export function ManualGameDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const form = useForm<ManualGameValues>({
    resolver: zodResolver(manualGameSchema),
    defaultValues: { name: "", imageUrl: "", duration: "none", notes: "" },
  });

  async function onSubmit(values: ManualGameValues) {
    setPending(true);
    const result = await addManualGame({
      name: values.name,
      imageUrl: values.imageUrl || undefined,
      duration: values.duration === "none" ? undefined : values.duration,
      notes: values.notes || undefined,
    });
    setPending(false);

    if (result.ok) {
      toast.success("Jeu ajouté à votre collection.");
      form.reset();
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" className="gap-2">
            <Plus className="size-4" aria-hidden="true" />
            Ajouter à la main
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter un jeu à la main</DialogTitle>
          <DialogDescription>
            Utile quand la fiche BoardGameGeek n&apos;est pas disponible.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom du jeu</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Harmonies" autoFocus />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image (facultatif)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://…" inputMode="url" />
                  </FormControl>
                  <FormDescription>Adresse https d&apos;une image.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Durée</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choisir une durée" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Non précisée</SelectItem>
                      {GAME_DURATIONS.map((duration) => (
                        <SelectItem key={duration} value={duration}>
                          {DURATION_LABELS[duration]} — {DURATION_DESCRIPTIONS[duration]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (facultatif)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={2}
                      placeholder="Une remarque, une variante…"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Ajouter le jeu
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
