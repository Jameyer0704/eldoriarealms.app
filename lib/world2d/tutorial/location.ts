/** Normalize hyphen and underscore location ids without importing a renderer. */
export function normalizeLearnLocationId(locationId: string): string {
  return locationId.trim().toLowerCase().replaceAll("_", "-")
}

const RIVERVALE_SLICE_IDS = new Set([
  "loc-lantern-bridge",
  "loc-rivervale",
  "rivervale",
  "loc-tarnished-flagon",
  "loc-rivervale-priory",
  "loc-rivervale-quays",
  "loc-hesk-orchard",
  "loc-cider-cellar",
])

export function isRivervaleSliceLocation(locationId: string | null | undefined): boolean {
  if (!locationId) return false
  const id = normalizeLearnLocationId(locationId)
  if (RIVERVALE_SLICE_IDS.has(id)) return true
  return id.includes("rivervale") || id.includes("lantern-bridge")
}

export function locationIdsMatch(a: string, b: string): boolean {
  return normalizeLearnLocationId(a) === normalizeLearnLocationId(b)
}
