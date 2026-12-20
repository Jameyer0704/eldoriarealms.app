import type { LocationId } from "@/lib/game/locations"

export type MapMarkerKind =
  | "docks"
  | "tavern"
  | "garden"
  | "tower"
  | "market"
  | "manor"
  | "grove"
  | "archive"
  | "hub"

const BY_LOCATION: Partial<Record<LocationId, MapMarkerKind>> = {
  loc_harbor_docks: "docks",
  loc_lantern_lark: "tavern",
  loc_moon_garden: "garden",
  loc_tide_observatory: "tower",
  loc_salt_market: "market",
  loc_maren_manor: "manor",
  loc_moonpetal_grove: "grove",
  loc_salt_archive: "archive",
}

export function markerKindForLocation(id: string, kind: "location" | "region_hub"): MapMarkerKind {
  if (kind === "region_hub") return "hub"
  return BY_LOCATION[id as LocationId] ?? "hub"
}