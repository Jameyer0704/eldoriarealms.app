import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import { WORLD_REALMS } from "@/lib/seo/world-realms"

export interface RelatedGuideLink {
  href: string
  title: string
  blurb: string
}

export interface RelatedContent {
  worlds: readonly RelatedGuideLink[]
  plays: readonly RelatedGuideLink[]
}

const REALM_COUNT = WORLD_REALMS.length
const PLAY_COUNT = PLAY_LANDINGS.length

function normalizeSlug(slug: string): string {
  if (typeof slug !== "string") return ""
  return slug.trim()
}

function realmLinkAt(index: number): RelatedGuideLink {
  const realm = WORLD_REALMS[index % REALM_COUNT]!
  return {
    href: `/world/${realm.slug}`,
    title: realm.title,
    blurb: realm.summary,
  }
}

function playLinkAt(index: number): RelatedGuideLink {
  const page = PLAY_LANDINGS[index % PLAY_COUNT]!
  return {
    href: page.path,
    title: page.heading,
    blurb: page.lede,
  }
}

function fallbackWorlds(): RelatedGuideLink[] {
  return [0, 1, 2].map((offset) => realmLinkAt(offset))
}

function fallbackPlays(): RelatedGuideLink[] {
  return [0, 1].map((offset) => playLinkAt(offset))
}

export function getRelatedContentForWorld(slug: string): RelatedContent {
  const key = normalizeSlug(slug)
  const index = WORLD_REALMS.findIndex((realm) => realm.slug === key)
  if (index < 0) {
    return { worlds: fallbackWorlds(), plays: fallbackPlays() }
  }
  const worlds = [1, 2, 3].map((offset) => realmLinkAt(index + offset))
  const playIndex = PLAY_LANDINGS.findIndex((page) => page.slug === WORLD_REALMS[index]!.playSlug)
  const playStart = playIndex >= 0 ? playIndex : 0
  const plays = [1, 2].map((offset) => playLinkAt(playStart + offset))
  return { worlds, plays }
}

export function getRelatedContentForPlay(slug: string): RelatedContent {
  const key = normalizeSlug(slug)
  const index = PLAY_LANDINGS.findIndex((page) => page.slug === key)
  if (index < 0) {
    return { worlds: fallbackWorlds(), plays: fallbackPlays() }
  }
  const plays = [1, 2].map((offset) => playLinkAt(index + offset))
  const realmIndex = WORLD_REALMS.findIndex((realm) => realm.playSlug === PLAY_LANDINGS[index]!.slug)
  const realmStart = realmIndex >= 0 ? realmIndex : 0
  const worlds = [0, 1, 2].map((offset) => realmLinkAt(realmStart + offset))
  return { worlds, plays }
}