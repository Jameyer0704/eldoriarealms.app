export const LIBRARY_ART_DAILY_CAP = 8
export const ANON_LIBRARY_ART_DAILY_CAP = 12

export function libraryArtGenerationAllowed(input: { used: number; cap: number }): boolean {
  const { used, cap } = input
  if (!Number.isFinite(used) || !Number.isFinite(cap)) return false
  if (used < 0 || cap <= 0) return false
  return used < cap
}