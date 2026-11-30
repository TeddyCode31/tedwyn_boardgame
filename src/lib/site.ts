export const SITE = {
  name: "MeepleTable",
  tagline: "Carnet de parties",
  description:
    "Collection de jeux de société, tournois entre amis et statistiques de parties.",
  contactEmail: "contact@meepletable.app",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;
