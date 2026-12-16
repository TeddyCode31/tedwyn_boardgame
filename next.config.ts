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
    // Restricted to BoardGameGeek image domains.
    //
    // `hostname: "**"` turned /_next/image into an open image proxy: reachable
    // without authentication, it allowed any https URL to be fetched through
    // the Vercel project.
    //
    // Manually added games carry an arbitrary URL: they are rendered with
    // `unoptimized` (see collection-card.tsx) and therefore never go through
    // the optimiser.
    remotePatterns: [
      { protocol: "https", hostname: "cf.geekdo-images.com" },
      { protocol: "https", hostname: "cf.geekdo-static.com" },
      { protocol: "https", hostname: "boardgamegeek.com" },
      { protocol: "https", hostname: "**.boardgamegeek.com" },
    ],
  },
};

export default nextConfig;
