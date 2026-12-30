import type React from "react"
import type { Metadata, Viewport } from "next"
import { AnalyticsGate } from "@/components/legal/analytics-gate"
import { CookieBanner } from "@/components/legal/cookie-banner"
import {
  Cinzel,
  Cormorant_Garamond,
  Crimson_Text,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google"
import { Toaster } from "sonner"
import { DeployRecovery } from "@/components/deploy-recovery"
import "./globals.css"
import {
  OG_IMAGE,
  OG_IMAGE_PATH,
  POSITIONING_LINE,
  SHARE_SITE_NAME,
  siteOriginFromEnv,
} from "@/lib/seo/public-routes"
import { getAuthSession } from "@/lib/auth"
import { hasValidGuestAcceptCookie } from "@/lib/auth/guest-session"

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
})

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
})

const mono = JetBrains_Mono({
  preload: false,
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
})

const landingDisplay = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
})

const landingBody = Crimson_Text({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-crimson",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
})

export const metadata: Metadata = {
  metadataBase: new URL(siteOriginFromEnv()),
  title: POSITIONING_LINE,
  description: POSITIONING_LINE,
  openGraph: {
    title: POSITIONING_LINE,
    description: POSITIONING_LINE,
    siteName: SHARE_SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: POSITIONING_LINE,
    description: POSITIONING_LINE,
    images: [OG_IMAGE_PATH],
  },
  icons: {
    icon: [
      { url: "/icon-light-32x32.png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-32x32.png", media: "(prefers-color-scheme: dark)" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Eldoria",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
}

export const viewport: Viewport = {
  themeColor: "#081929",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Pinch-to-zoom stays enabled for accessibility (WCAG 1.4.4 Resize Text).
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await getAuthSession()
  const guestSession = !session && (await hasValidGuestAcceptCookie())

  return (
    <html
      lang="en"
      className={`bg-background ${display.variable} ${sans.variable} ${mono.variable} ${landingDisplay.variable} ${landingBody.variable}`}
    >
      <body className="font-sans antialiased min-h-[100dvh] overflow-x-hidden safe-area-body">
        {children}
        <DeployRecovery />
        <AnalyticsGate guestSession={guestSession} />
        <CookieBanner />
        <Toaster richColors position="top-center" theme="dark" />
      </body>
    </html>
  )
}