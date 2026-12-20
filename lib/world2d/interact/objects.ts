import {
  asObjectList,
  objectFeetLogical,
  objectProps,
  objectType,
  propBool,
  propString,
  type TiledObjectLike,
} from "@/lib/world2d/npc/tiled"
import { canonicalHotspotId, canonicalNpcId, hotspotIdForCanonicalNpc } from "@/lib/world2d/hotspot-ids"

export type InteractKind = "npc" | "quest_giver" | "door" | "travel" | "sign" | "chest" | "hotspot"

export type Interactable = {
  id: string
  kind: InteractKind
  x: number
  y: number
  label: string
  npcId?: string
  questId?: string
  hotspotId?: string
  text?: string
  lootId?: string
  once?: boolean
  locked?: boolean
  targetMap?: string
  targetSpawn?: string
}

const KINDS = new Set<InteractKind>([
  "npc",
  "quest_giver",
  "door",
  "travel",
  "sign",
  "chest",
  "hotspot",
])

export function parseInteractables(map: unknown, objects: unknown): Interactable[] {
  const out: Interactable[] = []
  let i = 0
  for (const obj of asObjectList(objects) as TiledObjectLike[]) {
    const kind = objectType(obj) as InteractKind
    if (!KINDS.has(kind)) continue
    const props = objectProps(obj)
    const feet = objectFeetLogical(map, obj)
    const id = String(obj.id ?? `${kind}-${i++}`)
    const base: Interactable = {
      id,
      kind,
      x: feet.x,
      y: feet.y,
      label: propString(props, "label") || obj.name || kind,
    }
    if (kind === "npc" || kind === "quest_giver") {
      base.npcId = canonicalNpcId(propString(props, "npc_id") || obj.name || id)
      base.questId = propString(props, "quest_id") || undefined
      const hotspotProp = propString(props, "hotspot_id")
      base.hotspotId = hotspotProp ? canonicalHotspotId(hotspotProp) : hotspotIdForCanonicalNpc(base.npcId)
    } else if (kind === "door") {
      base.targetMap = propString(props, "target_map")
      base.targetSpawn = propString(props, "target_spawn")
      base.locked = propBool(props, "locked", false)
      base.label = propString(props, "label") || obj.name || "Door"
    } else if (kind === "travel") {
      base.targetMap = propString(props, "target_map")
      base.targetSpawn = propString(props, "target_spawn")
      base.label = propString(props, "label") || obj.name || "Travel"
    } else if (kind === "sign") {
      base.text = propString(props, "text") || obj.name || ""
      base.label = base.text || "Sign"
    } else if (kind === "chest") {
      base.lootId = propString(props, "loot_id") || obj.name || id
      base.once = propBool(props, "once", true)
    } else if (kind === "hotspot") {
      base.hotspotId = canonicalHotspotId(propString(props, "hotspot_id") || obj.name || id)
      base.label = propString(props, "label") || base.hotspotId
    }
    out.push(base)
  }
  return out
}

export type PromptVerb = "Talk" | "Open" | "Read" | "Enter"

export function promptVerbFor(kind: InteractKind, locked = false): PromptVerb {
  if (kind === "chest") return "Open"
  if (kind === "sign") return "Read"
  if (kind === "door" || kind === "travel") return "Enter"
  if (kind === "hotspot") return "Read"
  if (locked) return "Enter"
  return "Talk"
}

export function markerFrameFor(
  item: Interactable,
  opts?: { night?: boolean; questKind?: "available" | "in-progress" | "turn-in" | null },
): string {
  const tod = opts?.night ? "night" : "day"
  if (item.kind === "door") return item.locked ? `door-locked-${tod}` : `door-entrance-${tod}`
  if (item.kind === "travel") return `door-threshold-${tod}`
  if (item.kind === "quest_giver") {
    const q = opts?.questKind ?? "available"
    return `quest-marker-${q}`
  }
  if (item.kind === "sign" || item.kind === "hotspot") return `inspect-${tod}`
  if (item.kind === "chest") return `interact-sparkle-${tod}-0`
  return "talk-bubble"
}
