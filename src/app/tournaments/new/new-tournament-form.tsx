"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, Trash2, Trophy, UserRound } from "lucide-react";
import { toast } from "sonner";
import { createTournament } from "@/app/tournaments/actions";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

const formSchema = z.object({
  name: z.string().trim().min(1, "Donnez un nom au tournoi.").max(120),
  targetGames: z
    .string()
    .trim()
    .min(1, "Indiquez le nombre de parties.")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed >= 1 && parsed <= 200;
    }, "Indiquez un nombre entier entre 1 et 200."),
  players: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Le nom est obligatoire.").max(40),
      }),
    )
    .min(2, "Il faut au moins deux joueurs.")
    .max(8, "Huit joueurs maximum."),
});

type FormValues = z.infer<typeof formSchema>;

const PLAYER_TONES = [
  "bg-player-1-ink text-paper",
  "bg-player-2-ink text-paper",
  "bg-player-3-ink text-paper",
  "bg-player-4-ink text-paper",
  "bg-player-5-ink text-paper",
  "bg-player-6-ink text-paper",
  "bg-player-7-ink text-paper",
  "bg-player-8-ink text-paper",
];

export function NewTournamentForm({ ownerName }: { ownerName: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      targetGames: "10",
      players: [{ name: ownerName }, { name: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "players",
  });

  async function onSubmit(values: FormValues) {
    setPending(true);
    const result = await createTournament({
      name: values.name,
      targetGames: Number(values.targetGames),
      playerNames: values.players.map((player) => player.name),
    });
    setPending(false);

    if (result.ok && result.id) {
      toast.success("Tournoi créé. Que la meilleure main gagne !");
      router.push(`/tournaments/${result.id}`);
      router.refresh();
    } else if (!result.ok) {
      toast.error(result.error);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid gap-5 sm:grid-cols-[1fr_180px]">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="label-mono text-ink-faint">
                  Nom du tournoi
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Le duel des dimanches"
                    className="bg-paper h-11"
                    autoFocus
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="targetGames"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="label-mono text-ink-faint">
                  Parties prévues
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={200}
                    className="bg-paper h-11 font-mono"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-ink text-xl font-semibold">Les joueurs</h2>
              <p className="text-ink-soft mt-1 text-sm">
                Vous êtes le joueur n°1. Les autres n&apos;ont pas besoin de compte.
              </p>
            </div>
            <span className="label-mono text-ink-faint text-[0.6rem]">
              {fields.length} / 8
            </span>
          </div>

          <ul className="mt-4 space-y-3">
            {fields.map((field, index) => (
              <li key={field.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-1 grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm font-bold shadow-sm",
                    PLAYER_TONES[index % PLAYER_TONES.length],
                  )}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>

                <FormField
                  control={form.control}
                  name={`players.${index}.name`}
                  render={({ field: inputField }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="sr-only">Nom du joueur {index + 1}</FormLabel>
                      <FormControl>
                        <Input
                          {...inputField}
                          placeholder={index === 0 ? "Votre nom" : "Nom du joueur"}
                          className="bg-paper h-11"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {index === 0 ? (
                  <span className="label-mono text-ink-faint mt-3 inline-flex shrink-0 items-center gap-1 text-[0.55rem]">
                    <UserRound className="size-3" aria-hidden="true" />
                    Vous
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Retirer le joueur ${index + 1}`}
                    onClick={() => remove(index)}
                    disabled={fields.length <= 2}
                    className="text-ink-faint hover:bg-destructive/10 hover:text-destructive mt-0.5"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                )}
              </li>
            ))}
          </ul>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 gap-1.5"
            onClick={() => append({ name: "" })}
            disabled={fields.length >= 8}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Ajouter un joueur
          </Button>
          <FormDescription className="mt-2 text-xs">
            Entre 2 et 8 joueurs. Les noms restent modifiables plus tard.
          </FormDescription>
        </div>

        <div className="border-ink/15 flex flex-wrap items-center gap-3 border-t border-dashed pt-6">
          <Button type="submit" disabled={pending} className="gap-2">
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trophy className="size-4" aria-hidden="true" />
            )}
            Lancer le tournoi
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/tournaments")}
            disabled={pending}
          >
            Annuler
          </Button>
        </div>
      </form>
    </Form>
  );
}
