import type { MapNodeState } from "@/lib/game/explore/travel-types"

/** Visible map text. Rumored places keep their known name; only hidden nodes say Undiscovered. */
export function mapNodeDisplayLabel(state: MapNodeState, label: string): string {
  if (state === "undiscovered") return "Undiscovered"
  const trimmed = label.trim()
  return trimmed || "Undiscovered"
}

export function mapNodeStateLabel(state: MapNodeState): string {
  if (state === "current") return "You are here"
  if (state === "discovered") return "Discovered"
  if (state === "locked") return "Locked"
  return "Undiscovered"
}

export type MapNodeLabelPlacement = "start" | "end" | "below" | "above"

/** Keep a place name inside the chart instead of clipping it at the edge. */
export function mapNodeLabelPlacement(x: number, y: number): MapNodeLabelPlacement {
  if (y <= 0.16 && x < 0.72) return "start"
  if (x <= 0.28) return "start"
  if (x >= 0.72) return "end"
  if (y >= 0.68) return "above"
  return "below"
}
