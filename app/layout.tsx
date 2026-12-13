import type React from "react"
import type { Metadata, Viewport } from "next"
import { AnalyticsGate } from "@/components/legal/analytics-gate"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { Cinzel, Crimson_Text } from "next/font/google"
import { Toaster } from "sonner"
import { DeployRecovery } from "@/components/deploy-recovery"
import "./globals.css"
import { SEO_DESCRIPTION, siteOriginFromEnv } from "@/lib/seo/public-routes"

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" })
const crimsonText = Crimson_Text({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-crimson",
})

export const metadata: Metadata = {
  metadataBase: new URL(siteOriginFromEnv()),
  title: "Eldoria: Living Realms",
  description: SEO_DESCRIPTION,
  openGraph: {
    title: "Eldoria: Living Realms",
    description: SEO_DESCRIPTION,
    siteName: "Eldoria",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Eldoria: Living Realms",
    description: SEO_DESCRIPTION,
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
  themeColor: "#0d0d14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Pinch-to-zoom stays enabled for accessibility (WCAG 1.4.4 Resize Text).
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`bg-background ${cinzel.variable} ${crimsonText.variable}`}>
      <body className="font-sans antialiased min-h-[100dvh] overflow-x-hidden safe-area-body">
        {children}
        <DeployRecovery />
        <AnalyticsGate />
        <CookieBanner />
        <Toaster richColors position="top-center" theme="dark" />
      </body>
    </html>
  )
}
