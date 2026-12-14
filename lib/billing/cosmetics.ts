import catalogV2 from "./catalog-v2.json"

export type KeepsakePackId = "portrait_styles" | "journal_themes" | "hero_outfits" | "keepsake_bundle"

export const BILLING_ENTITLEMENTS_PREFIX = "__billing_entitlements:"

/** Marker values stored in pack_purchases.turns — never added to turnCredits. */
export const KEEPSAKE_TURN_MARKERS: Record<KeepsakePackId, number> = {
  portrait_styles: 910_001,
  journal_themes: 910_002,
  hero_outfits: 910_003,
  keepsake_bundle: 910_100,
}

export function isKeepsakeTurnMarker(turns: number): boolean {
  return turns >= 910_001 && turns <= 910_999
}

export function keepsakeProductsForMarker(turns: number): KeepsakePackId[] {
  if (turns === KEEPSAKE_TURN_MARKERS.keepsake_bundle) {
    return ["portrait_styles", "journal_themes", "hero_outfits"]
  }
  for (const [id, marker] of Object.entries(KEEPSAKE_TURN_MARKERS) as [KeepsakePackId, number][]) {
    if (marker === turns && id !== "keepsake_bundle") return [id]
  }
  return []
}

export function keepsakePackById(id: KeepsakePackId) {
  return catalogV2.keepsakePacks.find((p) => p.id === id)
}

export interface BillingEntitlements {
  ownedCosmetics: KeepsakePackId[]
}

export function parseBillingEntitlementsFromConditions(
  conditions: string[] | null | undefined,
): BillingEntitlements {
  const raw = (conditions ?? []).find((c) => c.startsWith(BILLING_ENTITLEMENTS_PREFIX))
  if (!raw) return { ownedCosmetics: [] }
  try {
    const parsed = JSON.parse(raw.slice(BILLING_ENTITLEMENTS_PREFIX.length)) as {
      ownedCosmetics?: unknown
    }
    const owned = Array.isArray(parsed.ownedCosmetics)
      ? parsed.ownedCosmetics.filter((v): v is KeepsakePackId => typeof v === "string")
      : []
    return { ownedCosmetics: [...new Set(owned)] }
  } catch {
    return { ownedCosmetics: [] }
  }
}

export function encodeBillingEntitlementsOnConditions(
  conditions: string[] | undefined,
  entitlements: BillingEntitlements,
): string[] {
  const rest = (conditions ?? []).filter((c) => !c.startsWith(BILLING_ENTITLEMENTS_PREFIX))
  if (entitlements.ownedCosmetics.length === 0) return rest
  return [
    ...rest,
    `${BILLING_ENTITLEMENTS_PREFIX}${JSON.stringify({
      ownedCosmetics: entitlements.ownedCosmetics,
    })}`,
  ]
}

export function mergeOwnedCosmetics(
  current: KeepsakePackId[],
  granted: KeepsakePackId[],
): KeepsakePackId[] {
  return [...new Set([...current, ...granted])]
}

export function productsGrantedByKeepsakePack(packId: KeepsakePackId): KeepsakePackId[] {
  if (packId === "keepsake_bundle") {
    return ["portrait_styles", "journal_themes", "hero_outfits"]
  }
  return [packId]
}