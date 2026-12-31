export type StageHotspotKind = "hotspot" | "exit" | "npc" | "inspect"

export type StageHotspotInput = {
  id: string
  label: string
  kind?: StageHotspotKind
  /** 0–1 plate space, or 0–100 if greater than 1. */
  x?: number
  y?: number
  disabled?: boolean
  locked?: boolean
}

export type StageHotspot = {
  id: string
  label: string
  kind: StageHotspotKind
  x: number
  y: number
  disabled: boolean
  locked: boolean
}

const DEFAULT_POINTS: Array<{ x: number; y: number }> = [
  { x: 0.22, y: 0.62 },
  { x: 0.48, y: 0.54 },
  { x: 0.74, y: 0.6 },
  { x: 0.34, y: 0.78 },
  { x: 0.66, y: 0.76 },
]

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.5
  const unit = value > 1 ? value / 100 : value
  return Math.min(0.92, Math.max(0.08, unit))
}

/** Keep the stage readable: at most five reachable points, never a 404-style empty crash. */
export function clampStageHotspots(inputs: StageHotspotInput[] | null | undefined): StageHotspot[] {
  const rows = (inputs ?? []).filter((row) => row.id?.trim() && row.label?.trim()).slice(0, 5)
  return rows.map((row, index) => {
    const fallback = DEFAULT_POINTS[index] ?? DEFAULT_POINTS[0]!
    return {
      id: row.id.trim(),
      label: row.label.trim(),
      kind: row.kind ?? "hotspot",
      x: row.x == null ? fallback.x : clamp01(row.x),
      y: row.y == null ? fallback.y : clamp01(row.y),
      disabled: Boolean(row.disabled),
      locked: Boolean(row.locked),
    }
  })
}

export function hotspotActionLabel(hotspot: StageHotspot): string {
  if (hotspot.locked) return `${hotspot.label} (locked)`
  if (hotspot.kind === "exit") return `Go to ${hotspot.label}`
  if (hotspot.kind === "npc") return `Talk to ${hotspot.label}`
  if (hotspot.kind === "inspect") return `Inspect ${hotspot.label}`
  return hotspot.label
}
