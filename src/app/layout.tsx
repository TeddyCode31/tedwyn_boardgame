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
    default: "MeepleTable — board game collection, tournaments and stats",
    template: "%s · MeepleTable",
  },
  description:
    "MeepleTable brings together your board game collection, tournaments with friends and match statistics in a notebook of index cards.",
  applicationName: "MeepleTable",
  keywords: ["board games", "collection", "tournaments", "statistics"],
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "MeepleTable",
    title: "MeepleTable — board game collection, tournaments and stats",
    description:
      "Your collection, your tournaments, your match stats — gathered in a notebook of index cards.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "MeepleTable",
    description:
      "Your board game collection, tournaments and match statistics.",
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
      lang="en"
      className={`${fraunces.variable} ${newsreader.variable} ${spaceMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#content"
          className="focus:bg-paper focus:text-ink sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader
          profile={
            profile ? { displayName: profile.displayName, email: profile.email } : null
          }
        />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
