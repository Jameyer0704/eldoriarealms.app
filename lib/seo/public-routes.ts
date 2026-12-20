import type { Metadata } from "next"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"
import { siteOriginFromEnv } from "@/lib/seo/default-origin"
import { worldRealmPaths } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export { siteOriginFromEnv }

export const SEO_DESCRIPTION =
  `Play a free AI fantasy RPG in your browser. You are the hero of Eldoria: make choices, roll dice, and keep a story that remembers you. Try 4 turns as a guest; a free account gets ${FREE_DAILY_AI_TURNS} turns a day. No download.`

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
  "/play/ai-fantasy-rpg",
  "/play/ai-romance-adventure-game",
  "/play/text-adventure-game-online",
  "/play/choose-your-own-adventure-romance",
  "/play/ai-dungeon-alternative",
  "/play/dnd-solo-campaign-ai",
  "/play/fantasy-story-game-for-women",
  "/play/cozy-fantasy-rpg-browser",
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