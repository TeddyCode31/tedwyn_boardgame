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
    remotePatterns: [
      // Images de jeux : BoardGameGeek et images ajoutées à la main (URL https).
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
