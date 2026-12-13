import type { Metadata } from "next"

export const SEO_DESCRIPTION =
  "Play a free AI fantasy RPG in your browser. You are the hero of Eldoria: make choices, roll dice, and keep a story that remembers you. Twelve turns a day, no download."

export const PUBLIC_SITEMAP_PATHS = [
  "/",
  "/pricing",
  "/terms",
  "/privacy",
  "/refunds",
  "/content-policy",
  "/cookies",
  "/dmca",
  "/acceptable-use",
  "/ai-disclosure",
  "/affiliate-terms",
] as const

export const ROBOTS_DISALLOW = ["/api/", "/admin/", "/game/", "/account/", "/dev/"] as const

export function siteOriginFromEnv(): string {
  return (process.env.BETTER_AUTH_URL?.trim() || "https://eldoria.app").replace(/\/$/, "")
}

export function publicPageMetadata(input: {
  title: string
  path: (typeof PUBLIC_SITEMAP_PATHS)[number]
  description?: string
}): Metadata {
  const origin = siteOriginFromEnv()
  const canonical = input.path === "/" ? origin : `${origin}${input.path}`
  const description = input.description ?? SEO_DESCRIPTION
  return {
    title: input.title,
    description,
    alternates: { canonical },
    openGraph: {
      title: input.title,
      description,
      url: canonical,
      siteName: "Eldoria",
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description,
    },
  }
}