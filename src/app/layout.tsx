// ─────────────────────────────────────────────────
// GIREAPP — Root Layout
// Server Component with font loading, providers,
// metadata, and theme support
// ─────────────────────────────────────────────────

import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { CookieConsent } from "@/components/shared/cookie-consent";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// ── Fonts ──

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

// ── Metadata (SEO) ──

export const metadata: Metadata = {
  title: {
    default: "GIREAPP — Get It Right Edu App",
    template: "%s | GIREAPP",
  },
  description:
    "Enabling Academic Excellence Across Africa. Personalised learning dashboards for Secondary, Tertiary, and Professional students with gamified assessments and mentorship.",
  keywords: [
    "education",
    "e-learning",
    "Africa",
    "LMS",
    "academic excellence",
    "GIREAPP",
    "online courses",
    "student portal",
    "gamification",
    "mentorship",
  ],
  authors: [{ name: "GIREAPP Team" }],
  creator: "GIREAPP",
  metadataBase: siteUrl(),
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "GIREAPP",
    title: "GIREAPP — Enabling Academic Excellence Across Africa",
    description:
      "Personalised learning paths with departmentalised dashboards and gamified assessments.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GIREAPP — Get It Right Edu App",
    description: "Enabling Academic Excellence Across Africa",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3730A3" },
    { media: "(prefers-color-scheme: dark)", color: "#1E1B4B" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// ── Root Layout ──

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased bg-background">
        {/* Light only for now: the dashboard shell has fixed light colours, so
            on a dark-mode device its headings turned white on a light page. */}
        <ThemeProvider
          attribute="class"
          forcedTheme="light"
          disableTransitionOnChange
        >
          {/* Skip to main content — WCAG 2.4.1 */}
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:text-sm focus:font-medium"
          >
            Skip to main content
          </a>

          {children}

          {/* Global components */}
          <CookieConsent />
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              duration: 5000,
              className: "font-sans",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
