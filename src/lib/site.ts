export const SITE = {
  name: "MeepleTable",
  tagline: "Game night log",
  description:
    "Board game collection, tournaments with friends and match statistics.",
  contactEmail: "contact@meepletable.app",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;
