import type { CampaignLibraryCard } from "@/lib/game/campaign-library"

const GENERIC_TITLES = new Set(["eldoria", "adventure", "new adventure", "untitled"])

export function isGenericCampaignTitle(name: string): boolean {
  return GENERIC_TITLES.has(name.trim().toLowerCase())
}

/** Card title for My Adventures — prefer hero + scenario over the default session name. */
export function campaignCardDisplayTitle(
  card: Pick<CampaignLibraryCard, "name" | "characterName" | "scenarioLabel">,
): string {
  const rawName = card.name.trim()
  const hero = card.characterName?.trim() ?? ""
  const scenario = card.scenarioLabel?.trim() ?? ""

  if (hero && (!rawName || isGenericCampaignTitle(rawName))) {
    return scenario ? `${hero} · ${scenario}` : hero
  }
  if (!rawName || isGenericCampaignTitle(rawName)) {
    return scenario || hero || "Adventure"
  }
  return rawName
}

export const ADVENTURE_CONTINUE_LABEL = "Continue"