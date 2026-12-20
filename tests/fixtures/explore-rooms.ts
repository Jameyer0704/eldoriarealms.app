import type { LocationRecord } from "@/lib/content/authored"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS } from "@/lib/game/explore/schema"
import { LOCATIONS } from "@/lib/game/locations"

export function syntheticExploreRooms() {
  return LOCATIONS.map(({ id }): LocationRecord => {
    const locationId = id.replaceAll("_", "-")
    return {
      id: locationId,
      name: id,
      kind: "room",
      region: "test",
      description: "Test room",
      rating: "pg13",
      explore: {
        schema: 1,
        locationId,
        region: "test",
        rating: "pg13",
        layers: { midground: { day: "test" } },
        walkable: Array(EXPLORE_WALK_ROWS).fill(".".repeat(EXPLORE_WALK_COLS)),
        spawns: { default: { x: 0.5, y: 0.5 } },
        hotspots: [],
        npcSpawns: [],
        exits: [],
      },
    }
  })
}
