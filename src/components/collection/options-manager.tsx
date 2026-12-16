"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addGameOption, deleteGameOption } from "@/app/collection/actions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CollectionOption } from "@/lib/collection/types";

const optionFormSchema = z
  .object({
    label: z.string().trim().min(1, "The setting name is required.").max(60),
    kind: z.enum(["boolean", "choice"]),
    choices: z.string().trim().max(400).optional(),
  })
  .refine(
    (value) =>
      value.kind === "boolean" ||
      (value.choices ?? "")
        .split(/[,;\n]/)
        .map((choice) => choice.trim())
        .filter(Boolean).length >= 2,
    {
      message: "Enter at least two choices, separated by commas.",
      path: ["choices"],
    },
  );

type OptionFormValues = z.infer<typeof optionFormSchema>;

function describeOption(option: CollectionOption): string {
  if (option.kind === "boolean") return "Yes / No";
  return option.choices.join(" · ");
}

export function OptionsManager({
  itemId,
  options,
}: {
  itemId: string;
  options: CollectionOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const router = useRouter();

  const form = useForm<OptionFormValues>({
    resolver: zodResolver(optionFormSchema),
    defaultValues: { label: "", kind: "boolean", choices: "" },
  });

  const kind = useWatch({ control: form.control, name: "kind" });

  async function onSubmit(values: OptionFormValues) {
    const choices =
      values.kind === "choice"
        ? Array.from(
            new Set(
              (values.choices ?? "")
                .split(/[,;\n]/)
                .map((choice) => choice.trim())
                .filter(Boolean),
            ),
          )
        : undefined;

    setPending(true);
    const result = await addGameOption(itemId, {
      label: values.label,
      kind: values.kind,
      choices,
    });
    setPending(false);

    if (result.ok) {
      toast.success("Setting added.");
      form.reset({ label: "", kind: "boolean", choices: "" });
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete(optionId: string) {
    setDeletingId(optionId);
    const result = await deleteGameOption(optionId, itemId);
    setDeletingId(null);

    if (result.ok) {
      toast.success("Setting deleted.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="space-y-4">
      {options.length > 0 ? (
        <ul className="space-y-2">
          {options.map((option) => (
            <li
              key={option.id}
              className="border-ink/10 bg-paper-shade/60 flex items-center justify-between gap-3 rounded-sm border px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-ink truncate text-sm font-semibold">{option.label}</p>
                <p className="text-ink-faint mt-0.5 truncate text-xs">
                  {describeOption(option)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete setting ${option.label}`}
                onClick={() => handleDelete(option.id)}
                disabled={deletingId !== null}
                className="text-ink-faint hover:bg-destructive/10 hover:text-destructive shrink-0"
              >
                {deletingId === option.id ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-ink/15 text-ink-soft flex items-start gap-2 rounded-sm border border-dashed px-3 py-4 text-sm">
          <SlidersHorizontal
            className="text-ink-faint mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          No settings for this game. Add its expansions, boards or variants.
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Plus className="size-3.5" aria-hidden="true" />
            Add a setting
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New setting</DialogTitle>
            <DialogDescription>
              A yes/no toggle or a choice among several options.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Setting name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Pearlbrook expansion" autoFocus />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="kind"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="boolean">Yes / No</SelectItem>
                        <SelectItem value="choice">Multiple choice</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {kind === "choice" ? (
                <FormField
                  control={form.control}
                  name="choices"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Possible choices</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Water, Land, Air" />
                      </FormControl>
                      <FormDescription>
                        Separate choices with commas.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <DialogFooter>
                <Button type="submit" disabled={pending}>
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  Add
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
