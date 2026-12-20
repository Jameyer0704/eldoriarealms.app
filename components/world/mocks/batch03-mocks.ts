import type { RoomActionChip } from "@/components/world/room-action-chips"
import type { RoomExitChip } from "@/components/world/room-exit-chips"
import type { LocationId } from "@/lib/game/locations"
import { readExploreTravelWorldState } from "@/lib/game/explore/travel-resolve"

/** Static Harbor Docks room fixture for Lyra batch-03 previews (no network). */
export const BATCH03_HARBOR_ROOM = {
  locationName: "Harbor Docks",
  timeOfDay: "dusk" as const,
  presenceNames: ["Ysra Venn", "Miri Vale"],
  actions: [
    { id: "inspect-register", label: "Study the tide register" },
    { id: "listen-gulls", label: "Listen to the gulls" },
  ] satisfies RoomActionChip[],
  exits: [
    { id: "lark", label: "The Lantern & Lark", walkSuffix: "a short walk" },
    { id: "garden", label: "Moon Garden", walkSuffix: "a short walk" },
    { id: "vault", label: "Harbor Vaults", locked: true, hidden: false },
    { id: "secret", label: "Hidden jetty", hidden: true },
  ] satisfies RoomExitChip[],
}

export function batch03HarborTravelState(
  memory: Record<string, unknown> = { questFlags: { grove_found: true } },
) {
  return readExploreTravelWorldState(memory, "loc_harbor_docks" as LocationId)
}

export const BATCH03_MAP_DECOR = {
  loc_lantern_lark: { romancePresent: true },
  loc_moon_garden: { tracked: true },
}