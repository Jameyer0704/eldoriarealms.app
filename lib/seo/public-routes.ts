import type { Metadata } from "next"
import { siteOriginFromEnv } from "@/lib/seo/default-origin"
import { OG_IMAGE_ALT, OG_IMAGE_PATH, SEO_DESCRIPTION, SHARE_SITE_NAME } from "@/lib/seo/positioning"
import { worldRealmPaths } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export { siteOriginFromEnv }
export {
  HOME_H1,
  OG_IMAGE_ALT,
  OG_IMAGE_PATH,
  POSITIONING_LINE,
  SEO_DESCRIPTION,
  SHARE_SITE_NAME,
} from "@/lib/seo/positioning"

export const SITEMAP_LASTMOD = "2026-12-20"

export const OG_IMAGE = {
  url: OG_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: OG_IMAGE_ALT,
} as const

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
  "/account",
  "/dev/",
  "/join/",
  "/invite/",
  "/adventures",
] as const

export const ROBOTS_ALLOW = ["/", "/s/"] as const

export function allPublicSitemapPaths(): string[] {
  const lore = lorePages().map((page) => `/world/${page.slug}`)
  return [...PUBLIC_SITEMAP_PATHS, ...lore, ...worldRealmPaths()]
}

export function publicPageMetadata(input: {
  title: string
  path: string
  description?: string
  image?: boolean
}): Metadata {
  const origin = siteOriginFromEnv()
  const canonical = input.path === "/" ? origin : `${origin}${input.path}`
  const description = input.description ?? SEO_DESCRIPTION
  // Omit the image only when a route file supplies its own opengraph-image.
  const images = input.image === false ? undefined : [OG_IMAGE]
  return {
    title: input.title,
    description,
    alternates: { canonical },
    openGraph: {
      title: input.title,
      description,
      url: canonical,
      siteName: SHARE_SITE_NAME,
      type: "website",
      locale: "en_US",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description,
      ...(images ? { images: [OG_IMAGE_PATH] } : {}),
    },
  }
}
