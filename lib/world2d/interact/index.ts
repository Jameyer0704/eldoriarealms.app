import { parseMapObjects, type TiledMapObject } from "@/lib/world2d/player/transitions"

export type InteractHandlers = {
  onTalk?: (npcCtx: { npcId: string; hotspotId?: string }) => void
  onDoor?: (door: unknown) => void
  onTravel?: (travel: unknown) => void
  onSign?: (text: string) => void
  onChest?: (loot: unknown) => void
  onHotspot?: (id: string) => void
}

type PromptLike = {
  visible?: boolean
  setVisible?: (value: boolean) => unknown
  setPosition?: (x: number, y: number) => unknown
  setDepth?: (depth: number) => unknown
  destroy?: () => void
}

type InteractSceneLike = {
  add?: {
    text?: (x: number, y: number, text: string, style?: Record<string, unknown>) => PromptLike
  }
}

function propValue(obj: TiledMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((p) => p.name === name)?.value
  return props[name]
}

export function createInteractions(scene: unknown, objects: unknown, handlers: InteractHandlers) {
  const interactScene = (scene ?? {}) as InteractSceneLike
  const raw = Array.isArray(objects) ? (objects as TiledMapObject[]) : []
  const artObjects = raw.some((obj) => (obj.width ?? 0) >= 64 || obj.x >= 96 * 32)
  const parsed = parseMapObjects(raw, artObjects ? { tilewidth: 64, scale: 0.5 } : { tilewidth: 32, scale: 1 })
  const prompt = interactScene.add?.text?.(0, 0, "Talk", {
    fontSize: "12px",
    color: "#f4e8c1",
    backgroundColor: "#1a1f28",
  })
  prompt?.setVisible?.(false)
  prompt?.setDepth?.(100_001)

  let player = { x: 0, y: 0 }
  let nearest:
    | { kind: "npc"; npcId: string; hotspotId: string; x: number; y: number }
    | { kind: "door"; door: (typeof parsed.doors)[number] }
    | { kind: "hotspot"; hotspotId: string }
    | { kind: "sign"; text: string }
    | { kind: "chest"; loot: unknown }
    | null = null

  return {
    update(nextPlayer: { x: number; y: number }) {
      player = nextPlayer
      nearest = null
      let best = 56
      for (const npc of parsed.npcs) {
        const d = Math.hypot(player.x - npc.x, player.y - npc.y)
        if (d <= best) {
          best = d
          nearest = { kind: "npc", npcId: npc.npcId, hotspotId: npc.hotspotId, x: npc.x, y: npc.y }
        }
      }
      for (const door of parsed.doors) {
        const standX = door.standTileX ?? door.tileX
        const standY = door.standTileY ?? door.tileY
        const cx = typeof standX === "number" ? standX * 32 + 16 : door.x + door.width / 2
        const cy = typeof standY === "number" ? standY * 32 + 16 : door.y + door.height
        const d = Math.hypot(player.x - cx, player.y - cy)
        if (d <= best) {
          best = d
          nearest = { kind: "door", door }
        }
      }
      for (const hotspot of parsed.hotspots) {
        const d = Math.hypot(player.x - hotspot.tileX * 32 - 16, player.y - hotspot.tileY * 32 - 16)
        if (d <= best) {
          best = d
          nearest = { kind: "hotspot", hotspotId: hotspot.hotspotId }
        }
      }
      for (const obj of raw) {
        const kind = String(obj.type || obj.class || "").toLowerCase()
        if (kind === "sign") {
          const d = Math.hypot(player.x - obj.x, player.y - obj.y)
          if (d <= best) {
            best = d
            nearest = { kind: "sign", text: String(propValue(obj, "text") ?? "") }
          }
        }
        if (kind === "chest") {
          const d = Math.hypot(player.x - obj.x, player.y - obj.y)
          if (d <= best) {
            best = d
            nearest = { kind: "chest", loot: propValue(obj, "loot_id") }
          }
        }
      }
      if (nearest?.kind === "npc") {
        prompt?.setVisible?.(true)
        prompt?.setPosition?.(nearest.x, nearest.y - 36)
      } else {
        prompt?.setVisible?.(false)
      }
    },
    trigger() {
      if (!nearest) return
      if (nearest.kind === "npc") handlers.onTalk?.({ npcId: nearest.npcId, hotspotId: nearest.hotspotId })
      else if (nearest.kind === "door") {
        if (nearest.door.kind === "travel") handlers.onTravel?.(nearest.door)
        else handlers.onDoor?.(nearest.door)
      } else if (nearest.kind === "hotspot") handlers.onHotspot?.(nearest.hotspotId)
      else if (nearest.kind === "sign") handlers.onSign?.(nearest.text)
      else if (nearest.kind === "chest") handlers.onChest?.(nearest.loot)
    },
    destroy() {
      prompt?.destroy?.()
    },
  }
}
