import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Restreint aux domaines d'images de BoardGameGeek.
    //
    // `hostname: "**"` transformait /_next/image en proxy d'images ouvert :
    // joignable sans authentification, il permettait de faire transiter
    // n'importe quelle URL https par le projet Vercel.
    //
    // Les jeux ajoutés à la main portent une URL arbitraire : ils sont rendus
    // avec `unoptimized` (voir collection-card.tsx) et ne passent donc pas par
    // l'optimiseur.
    remotePatterns: [
      { protocol: "https", hostname: "cf.geekdo-images.com" },
      { protocol: "https", hostname: "cf.geekdo-static.com" },
      { protocol: "https", hostname: "boardgamegeek.com" },
      { protocol: "https", hostname: "**.boardgamegeek.com" },
    ],
  },
};

export default nextConfig;
