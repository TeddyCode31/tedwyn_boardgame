"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2, Mail, TriangleAlert } from "lucide-react";
import {
  requestMagicLink,
  signInWithGoogleAction,
  type AuthActionResult,
} from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Renseignez votre adresse e-mail.")
    .email("Cette adresse e-mail n'est pas valide."),
});

type LoginValues = z.infer<typeof loginSchema>;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.27-2.09 3.57-5.17 3.57-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.28 6.62l3.99 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [result, setResult] = useState<AuthActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "" },
  });

  function onSubmit(values: LoginValues) {
    startTransition(async () => {
      const response = await requestMagicLink(values.email, next);
      setResult(response);
    });
  }

  if (result?.status === "sent") {
    return (
      <div className="space-y-5 text-center">
        <span className="bg-player-7/15 text-player-7-ink mx-auto grid size-12 place-items-center rounded-full">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-2">
          <h2 className="font-display text-ink text-xl font-semibold">Lien envoyé</h2>
          <p className="text-ink-soft text-sm leading-relaxed">{result.message}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setResult(null)}
          className="w-full"
        >
          Utiliser une autre adresse
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adresse e-mail</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Mail
                      className="text-ink-faint pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <Input
                      {...field}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="vous@exemple.fr"
                      className="bg-paper h-11 pl-9"
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {result?.status === "error" ? (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-sm border px-3 py-2 text-sm"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {result.message}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Recevoir un lien de connexion
          </Button>
        </form>
      </Form>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="bg-ink/15 h-px flex-1" />
        <span className="label-mono text-ink-faint text-[0.6rem]">ou</span>
        <span className="bg-ink/15 h-px flex-1" />
      </div>

      <form action={signInWithGoogleAction}>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <Button type="submit" variant="outline" size="lg" className="w-full">
          <GoogleIcon />
          Continuer avec Google
        </Button>
      </form>

      <p className="text-ink-faint text-center text-xs leading-relaxed">
        Pas de mot de passe : un lien unique vous connecte. Les autres joueurs de vos
        tournois n&apos;ont pas besoin de compte.
      </p>
    </div>
  );
}
