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
]

export const LEVELS: LevelDef[] = RAW_LEVELS.map((raw) => parseLevelDef(raw))

export function getLevelDef(locationId: string): LevelDef | undefined {
  return LEVELS.find((level) => level.locationId === locationId)
}

export function requireLevelDef(locationId: string): LevelDef {
  const level = getLevelDef(locationId)
  if (!level) throw new Error(`No LevelDef for ${locationId}`)
  return level
}
