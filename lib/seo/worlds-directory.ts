import { WORLD_REALMS } from "@/lib/seo/world-realms"

export interface WorldDirectoryCard {
  slug: string
  title: string
  kicker: string
  summary: string
  vibeId: string
  vibeLabel: string
  chronicleHref: string
  playHref: string
  playLabel: string
}

export interface WorldDirectoryFilter {
  id: string
  label: string
}

export function worldDirectoryCards(): readonly WorldDirectoryCard[] {
  return WORLD_REALMS.map((realm) => ({
    slug: realm.slug,
    title: realm.title,
    kicker: realm.kicker,
    summary: realm.summary,
    vibeId: realm.playSlug,
    vibeLabel: realm.playLabel,
    chronicleHref: `/world/${realm.slug}`,
    playHref: `/?scenario=${realm.scenarioId}`,
    playLabel: realm.ctaLabel,
  }))
}

export function worldDirectoryFilters(
  cards: readonly WorldDirectoryCard[] = worldDirectoryCards(),
): readonly WorldDirectoryFilter[] {
  const seen = new Set<string>()
  const filters: WorldDirectoryFilter[] = [{ id: "all", label: "All Realms" }]
  for (const card of cards) {
    if (seen.has(card.vibeId)) continue
    seen.add(card.vibeId)
    filters.push({ id: card.vibeId, label: card.vibeLabel })
  }
  return filters
}

export function filterWorldDirectory(
  cards: readonly WorldDirectoryCard[],
  filterId: string,
): readonly WorldDirectoryCard[] {
  if (filterId === "all" || !cards.some((card) => card.vibeId === filterId)) return [...cards]
  return cards.filter((card) => card.vibeId === filterId)
}