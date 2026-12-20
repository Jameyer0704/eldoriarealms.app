import { placesInRegion, type PlaceRegionId } from "@/lib/content/places"
import { REGION_HERO_IMAGE, REGION_INTRO_PARAGRAPHS } from "@/lib/world/region-public"
import { worldRealmByRegionId } from "@/lib/seo/world-realms"
import {
  ELDORIA_CENTRAL_MYSTERY,
  ELDORIA_FACTIONS,
  ELDORIA_REGIONS,
} from "@/lib/world/eldoria-bible"
import { ELDORIA_NPC_CAST } from "@/lib/world/npc-cast"

export type LoreKind = "mystery" | "region" | "faction" | "companion"

export interface LoreRelatedLink {
  href: string
  label: string
}

export interface LorePage {
  slug: string
  kind: LoreKind
  title: string
  kicker: string
  summary: string
  body: string[]
  related: LoreRelatedLink[]
  places?: { name: string; mood: string; hook: string }[]
  regionId?: PlaceRegionId
  heroImage?: string
}

const PLAY_LINKS: LoreRelatedLink[] = [{ href: "/worlds", label: "All of Eldoria" }]

function withPlayLinks(related: LoreRelatedLink[]): LoreRelatedLink[] {
  const seen = new Set<string>()
  const out: LoreRelatedLink[] = []
  for (const link of [...related, ...PLAY_LINKS]) {
    if (seen.has(link.href)) continue
    seen.add(link.href)
    out.push(link)
  }
  return out
}

function buildMysteryPage(): LorePage {
  return {
    slug: "hollow-crown",
    kind: "mystery",
    title: ELDORIA_CENTRAL_MYSTERY.title,
    kicker: "The central mystery",
    summary: ELDORIA_CENTRAL_MYSTERY.hook,
    body: [...ELDORIA_CENTRAL_MYSTERY.arcs],
    related: withPlayLinks([]),
  }
}

function buildRegionPage(region: (typeof ELDORIA_REGIONS)[number]): LorePage {
  const realm = worldRealmByRegionId(region.id)
  const related: LoreRelatedLink[] = realm
    ? [{ href: `/world/${realm.slug}`, label: realm.title }]
    : []
  const regionId = region.id as PlaceRegionId
  return {
    slug: region.id,
    kind: "region",
    title: region.name,
    kicker: "Realm",
    summary: region.mood,
    body: [...REGION_INTRO_PARAGRAPHS[regionId]],
    related: withPlayLinks(related),
    regionId,
    heroImage: REGION_HERO_IMAGE[regionId],
    places: placesInRegion(regionId).map((place) => ({
      name: place.name,
      mood: place.mood,
      hook: place.hook,
    })),
  }
}

function buildFactionPage(faction: (typeof ELDORIA_FACTIONS)[number]): LorePage {
  const related: LoreRelatedLink[] = ELDORIA_NPC_CAST.filter((n) => n.faction === faction.id).map(
    (npc) => ({ href: `/world/${npc.id}`, label: npc.name }),
  )
  return {
    slug: faction.id,
    kind: "faction",
    title: faction.name,
    kicker: "Faction",
    summary: faction.want,
    body: [`${faction.name} wants ${faction.want}`],
    related: withPlayLinks(related),
  }
}

function buildCompanionPage(npc: (typeof ELDORIA_NPC_CAST)[number]): LorePage {
  const related: LoreRelatedLink[] = []
  const region = ELDORIA_REGIONS.find((r) => r.name === npc.region)
  if (region) {
    related.push({ href: `/world/${region.id}`, label: region.name })
  }
  return {
    slug: npc.id,
    kind: "companion",
    title: npc.name,
    kicker: "Companion",
    summary: `${npc.role} in ${npc.region}.`,
    body: [
      `${npc.name} is ${npc.role} in ${npc.region}.`,
      `Voice: ${npc.voice}.`,
      `What they want: ${npc.want}`,
    ],
    related: withPlayLinks(related),
  }
}

export function lorePages(): LorePage[] {
  return [
    buildMysteryPage(),
    ...ELDORIA_REGIONS.map(buildRegionPage),
    ...ELDORIA_FACTIONS.map(buildFactionPage),
    ...ELDORIA_NPC_CAST.map(buildCompanionPage),
  ]
}

export function lorePageBySlug(slug: string): LorePage | undefined {
  return lorePages().find((p) => p.slug === slug)
}