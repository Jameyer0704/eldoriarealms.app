export type LightKind = "torch" | "lamp" | "window"

export const FLICKER_PERIOD_MS: Record<LightKind, number> = {
  torch: 90,
  lamp: 170,
  window: 480,
}

export function normalizeLightKind(raw: unknown): LightKind {
  const value = String(raw ?? "lamp").toLowerCase()
  if (value === "torch" || value === "lamp" || value === "window") return value
  return "lamp"
}

/** Deterministic 0.45–1 intensity for a light at `timeMs`. */
export function flickerIntensity(kind: LightKind, timeMs: number, seed: number): number {
  const period = FLICKER_PERIOD_MS[kind]
  const t = timeMs / period + seed
  const wave =
    kind === "window"
      ? 0.86 + 0.08 * Math.sin(t * 1.1) + 0.04 * Math.sin(t * 2.3 + seed)
      : 0.7 + 0.18 * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 3.3 + seed * 1.9)
  return Math.min(1, Math.max(0.45, wave))
}

export function flickerSeed(x: number, y: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}
