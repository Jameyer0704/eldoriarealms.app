import type { LevelDef } from "@/lib/world3d/types"
import { parseLevelDef } from "./schema"
import harborDocks from "./defs/loc-harbor-docks.json"
import saltMarket from "./defs/loc-salt-market.json"
import lanternLark from "./defs/loc-lantern-lark.json"
import saltArchive from "./defs/loc-salt-archive.json"
import marenManor from "./defs/loc-maren-manor.json"
import tideObservatory from "./defs/loc-tide-observatory.json"
import lanternBridge from "./defs/loc-lantern-bridge.json"
import rivervaleQuays from "./defs/loc-rivervale-quays.json"
import rivervalePriory from "./defs/loc-rivervale-priory.json"
import ysrasCove from "./defs/loc-ysras-cove.json"
import nerissaReefShrine from "./defs/loc-nerissa-reef-shrine.json"
import harborVaults from "./defs/loc-harbor-vaults.json"
import tarnishedFlagon from "./defs/loc-tarnished-flagon.json"
import ciderCellar from "./defs/loc-cider-cellar.json"
import heskOrchard from "./defs/loc-hesk-orchard.json"
import moonpetalGrove from "./defs/loc-moonpetal-grove.json"
import moonGarden from "./defs/loc-moon-garden.json"

export const LEVEL_IDS = [
  "loc-harbor-docks",
  "loc-salt-market",
  "loc-lantern-lark",
  "loc-salt-archive",
  "loc-maren-manor",
  "loc-tide-observatory",
  "loc-lantern-bridge",
  "loc-rivervale-quays",
  "loc-rivervale-priory",
  "loc-ysras-cove",
  "loc-nerissa-reef-shrine",
  "loc-harbor-vaults",
  "loc-tarnished-flagon",
  "loc-cider-cellar",
  "loc-hesk-orchard",
  "loc-moonpetal-grove",
  "loc-moon-garden",
] as const

export type AuthoredLevelId = (typeof LEVEL_IDS)[number]

const RAW_LEVELS: unknown[] = [
  harborDocks,
  saltMarket,
  lanternLark,
  saltArchive,
  marenManor,
  tideObservatory,
  lanternBridge,
  rivervaleQuays,
  rivervalePriory,
  ysrasCove,
  nerissaReefShrine,
  harborVaults,
  tarnishedFlagon,
  ciderCellar,
  heskOrchard,
  moonpetalGrove,
  moonGarden,
]

export const LEVELS: LevelDef[] = RAW_LEVELS.map((raw) => parseLevelDef(raw))

export function getLevelDef(locationId: string): LevelDef | undefined {
  const canonical = locationId.replaceAll("_", "-")
  return LEVELS.find((level) => level.locationId === canonical || level.locationId === locationId)
}

export function requireLevelDef(locationId: string): LevelDef {
  const level = getLevelDef(locationId)
  if (!level) throw new Error(`No LevelDef for ${locationId}`)
  return level
}
