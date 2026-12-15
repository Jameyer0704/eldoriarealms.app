import type { Metadata } from "next"
import { worldRealmPaths } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export const SEO_TITLE = "Eldoria: Living Realms | Fantasy RPG"
export const PUBLIC_PRODUCTION_ORIGIN = "https://www.eldoriarealms.app"

export const SEO_DESCRIPTION =
  "Play a free browser-based fantasy RPG. Create a hero, roll dice, and explore a story shaped by your choices. Play solo or with friends. No download."

export const PUBLIC_SITEMAP_PATHS = [
  "/",
  "/pricing",
  "/faq",
  "/terms",
  "/privacy",
  "/refunds",
  "/content-policy",
  "/cookies",
  "/dmca",
  "/acceptable-use",
  "/ai-disclosure",
  "/affiliate-terms",
  "/world",
  "/worlds",
  "/guides",
  "/play/fantasy-romance",
  "/play/solo-rpg",
  "/play/gothic-romance",
  "/play/cozy-fantasy",
  "/play/dark-fantasy",
  "/play/coop-rpg",
] as const

export const ROBOTS_DISALLOW = [
  "/api/",
  "/admin/",
  "/game/",
  "/account/",
  "/dev/",
  "/join/",
  "/invite/",
  "/adventures",
] as const

export function siteOriginFromEnv(): string {
  // Public production metadata is independent of Better Auth’s callback origin.
  // Keep preview and local behavior unchanged.
  if (process.env.VERCEL_ENV === "production") return PUBLIC_PRODUCTION_ORIGIN
  return (process.env.BETTER_AUTH_URL?.trim() || "https://eldoria.app").replace(/\/$/, "")
}

export function allPublicSitemapPaths(): string[] {
  const lore = lorePages().map((page) => `/world/${page.slug}`)
  return [...PUBLIC_SITEMAP_PATHS, ...lore, ...worldRealmPaths()]
}

export function publicPageMetadata(input: {
  title: string
  path: string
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
      siteName: "Eldoria: Living Realms",
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      images: ["/opengraph-image"],
      title: input.title,
      description,
    },
  }
}