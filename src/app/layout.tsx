import type { Metadata, Viewport } from "next";
import { Fraunces, Newsreader, Space_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getCurrentProfile } from "@/lib/supabase/server";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MeepleTable — collection, tournois et statistiques de jeux de société",
    template: "%s · MeepleTable",
  },
  description:
    "MeepleTable réunit votre collection de jeux de société, vos tournois entre amis et les statistiques de vos parties, dans un carnet de fiches bristol.",
  applicationName: "MeepleTable",
  keywords: ["jeux de société", "collection", "tournois", "statistiques", "board games"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "MeepleTable",
    title: "MeepleTable — collection, tournois et statistiques de jeux de société",
    description:
      "Votre collection, vos tournois, vos statistiques de parties — réunis dans un carnet de fiches bristol.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "MeepleTable",
    description:
      "Votre collection, vos tournois, vos statistiques de parties de jeux de société.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#223227",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const profile = await getCurrentProfile();

  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${newsreader.variable} ${spaceMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#contenu"
          className="focus:bg-paper focus:text-ink sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:px-4 focus:py-2"
        >
          Aller au contenu
        </a>
        <SiteHeader
          profile={
            profile ? { displayName: profile.displayName, email: profile.email } : null
          }
        />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
