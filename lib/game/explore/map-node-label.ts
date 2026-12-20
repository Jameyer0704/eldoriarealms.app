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
