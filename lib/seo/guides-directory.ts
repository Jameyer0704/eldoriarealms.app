import { PLAY_LANDINGS } from "@/lib/seo/play-landings"

export interface GuideDirectoryCard {
  slug: string
  title: string
  summary: string
  themeId: string
  themeLabel: string
  guideHref: string
  playHref: string
  playLabel: string
}

export interface GuideDirectoryFilter {
  id: string
  label: string
}

export function guideThemeLabel(title: string): string {
  const head = title.split(" — ")[0]?.trim() ?? ""
  const stripped = head.replace(/ RPG$/, "")
  return stripped || title.trim()
}

export function guideDirectoryCards(): readonly GuideDirectoryCard[] {
  return PLAY_LANDINGS.map((page) => ({
    slug: page.slug,
    title: page.heading,
    summary: page.lede,
    themeId: page.slug,
    themeLabel: guideThemeLabel(page.title),
    guideHref: page.path,
    playHref: `/?scenario=${page.scenarioId}`,
    playLabel: page.playLabel,
  }))
}

export function guideDirectoryFilters(
  cards: readonly GuideDirectoryCard[] = guideDirectoryCards(),
): readonly GuideDirectoryFilter[] {
  const seen = new Set<string>()
  const filters: GuideDirectoryFilter[] = [{ id: "all", label: "All Guides" }]
  for (const card of cards) {
    if (seen.has(card.themeId)) continue
    seen.add(card.themeId)
    filters.push({ id: card.themeId, label: card.themeLabel })
  }
  return filters
}

export function filterGuideDirectory(
  cards: readonly GuideDirectoryCard[],
  filterId: string,
): readonly GuideDirectoryCard[] {
  if (filterId === "all" || !cards.some((card) => card.themeId === filterId)) return [...cards]
  return cards.filter((card) => card.themeId === filterId)
}