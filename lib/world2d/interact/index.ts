import { ART_SPRITE_SCALE, MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"
import { questMarkerKindForNpc } from "@/lib/world2d/quest-markers"
import { type NpcTalkContext } from "@/lib/world2d/npc/context"
import { commitNpcTalk } from "@/lib/world2d/npc/talk"
import { nearestInRange } from "@/lib/world2d/npc/proximity"
import { canonicalNpcId, npcIdsEquivalent } from "@/lib/world2d/hotspot-ids"
import { isChestOpened, takenLootFromMemory } from "@/lib/world2d/interact/chests"
import {
  markerFrameFor,
  parseInteractables,
  promptVerbFor,
  type Interactable,
  type PromptVerb,
} from "@/lib/world2d/interact/objects"
import { resolveTiledObjects } from "@/lib/world2d/npc/tiled"

export type { Interactable, PromptVerb }
export { parseInteractables, promptVerbFor, markerFrameFor }
export {
  createWorld2dDmHandlers,
  submitWorld2dDmTurn,
  buildTalkHandoff,
  buildHotspotHandoff,
  buildSignHandoff,
  buildChestHandoff,
} from "@/lib/world2d/interact/handoff"
export { isChestOpened, markChestOpened, takenLootFromMemory } from "@/lib/world2d/interact/chests"
export {
  INTERACT_MISS,
  isTypingTarget,
  resolveWorld2dHotspot,
  resolveWorld2dNpcTalk,
} from "@/lib/world2d/interact/resolve"

export const INTERACT_RANGE_PX = 48
export const SLICE_MARKERS_ATLAS_KEY = "slice-markers"
export const SLICE_MARKERS_ATLAS_PNG = "/world/markers/slice-markers-atlas.png"
export const SLICE_MARKERS_ATLAS_JSON = "/world/markers/slice-markers-atlas.json"
/** NPC feet sit at the sprite origin; lift bubbles above the 48px display height. */
export const NPC_MARKER_LIFT_PX = 52
export const PROP_MARKER_LIFT_PX = 20

function markerLiftPx(kind: Interactable["kind"]): number {
  return kind === "npc" || kind === "quest_giver" ? NPC_MARKER_LIFT_PX : PROP_MARKER_LIFT_PX
}

export type ChestLoot = {
  loot_id: string
  once: boolean
  chestId?: string
}

export type DoorPayload = {
  target_map: string
  target_spawn: string
  locked: boolean
  label: string
  hotspotId?: string
}

export type TravelPayload = {
  target_map: string
  target_spawn: string
  label: string
  hotspotId?: string
}

export type InteractHandlers = {
  onTalk: (npcCtx: NpcTalkContext) => void | Promise<void>
  onDoor: (door: DoorPayload) => void | Promise<void>
  onTravel: (t: TravelPayload) => void | Promise<void>
  onSign: (text: string) => void | Promise<void>
  onChest: (loot: ChestLoot | string) => void | boolean | Promise<void | boolean>
  onHotspot: (id: string) => void | Promise<void>
  takenLoot?: string[]
  storyMemory?: unknown
  mapId?: string
  locationId?: string
  mobile?: boolean
  night?: boolean
}

export type InteractPromptState = {
  visible: boolean
  verb: PromptVerb
  desktopKey: "E"
  mobile: boolean
  x: number
  y: number
  kind: Interactable["kind"] | null
  markerFrame: string | null
}

export type CreateInteractionsHandle = {
  update: (player: { x: number; y: number }) => void
  trigger: () => Promise<void>
  prompt: () => InteractPromptState
  nearest: () => Interactable | null
}

type InteractGo = {
  setScale?: (n: number) => unknown
  setOrigin?: (x: number, y?: number) => unknown
  setDepth?: (n: number) => unknown
  setVisible?: (v: boolean) => unknown
  setPosition?: (x: number, y: number) => unknown
  setText?: (text: string) => unknown
  setStrokeStyle?: (width: number, color: number) => unknown
  setInteractive?: (opts?: unknown) => unknown
  setSize?: (w: number, h: number) => unknown
  on?: (event: string, fn: () => void) => unknown
  list?: unknown[]
}

type SceneLike = {
  add?: {
    image?: (x: number, y: number, key: string, frame?: string) => InteractGo
    text?: (x: number, y: number, text: string, style?: unknown) => InteractGo
    rectangle?: (x: number, y: number, w: number, h: number, color: number, alpha?: number) => InteractGo
    container?: (x: number, y: number, children: unknown[]) => InteractGo
  }
  textures?: { exists: (key: string) => boolean }
  sys?: { game?: { device?: { input?: { touch?: boolean }; os?: { desktop?: boolean } } } }
  world2dNpcActors?: Array<{ npcId: string; x: number; y: number }>
  map?: unknown
  tilemap?: unknown
  cache?: { tilemap?: { get?: (key: string) => { data?: unknown } | undefined } }
}

function mapFromScene(scene: SceneLike, objects: unknown): unknown {
  const rec = scene as SceneLike & {
    map?: unknown
    tilemap?: unknown
    cache?: { tilemap?: { get?: (key: string) => { data?: unknown } | undefined } }
  }
  if (rec.map) return rec.map
  if (rec.tilemap) return rec.tilemap
  const cached = rec.cache?.tilemap?.get?.("region-map")
  if (cached?.data) return cached.data
  if (cached) return cached
  if (objects && typeof objects === "object" && !Array.isArray(objects)) {
    const tiled = objects as { tilewidth?: number; tileWidth?: number; layers?: unknown }
    if (tiled.tilewidth || tiled.tileWidth || tiled.layers) return objects
  }
  const list = resolveTiledObjects(null, objects)
  const max = list.reduce((m, obj) => Math.max(m, obj.x ?? 0, obj.y ?? 0), 0)
  // 96×54 logical map is 3072×1728; maps-v1 uses 64px tiles (6144×3456).
  if (max > 1728) return { tileWidth: 64, width: 96, height: 54 }
  return { tileWidth: 32, width: 96, height: 54 }
}

function detectMobile(scene: SceneLike, override?: boolean): boolean {
  if (typeof override === "boolean") return override
  const device = scene.sys?.game?.device
  if (device?.input?.touch && !device.os?.desktop) return true
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(pointer: coarse)").matches
  }
  return false
}

function atlasKey(scene: SceneLike): string | null {
  if (scene.textures?.exists(SLICE_MARKERS_ATLAS_KEY)) return SLICE_MARKERS_ATLAS_KEY
  if (scene.textures?.exists("world-ui")) return "world-ui"
  return null
}

/**
 * Proximity interactions for npc, quest_giver, door, travel, sign, chest, hotspot.
 * Contract: createInteractions(scene, objects, handlers) -> { update(player), trigger() }
 */
export function createInteractions(
  scene: SceneLike,
  objects: unknown,
  handlers: InteractHandlers,
): CreateInteractionsHandle {
  const mapGuess = mapFromScene(scene, objects)
  const items = parseInteractables(mapGuess, objects).filter((item) => {
    if (item.kind !== "chest" || item.once === false) return true
    const taken = handlers.takenLoot ?? takenLootFromMemory(handlers.storyMemory)
    return !isChestOpened(taken, item.lootId ?? item.id, item.id)
  })
  const openedOnce = new Set<string>()

  const mobile = detectMobile(scene, handlers.mobile)
  const night = Boolean(handlers.night)
  const key = atlasKey(scene)
  const markers = new Map<string, InteractGo>()

  if (scene.add?.image && key) {
    for (const item of items) {
      const questKind =
        item.kind === "quest_giver" && item.npcId
          ? questMarkerKindForNpc(handlers.storyMemory, item.npcId)
          : item.kind === "quest_giver"
            ? "available"
            : null
      const frame = markerFrameFor(item, { night, questKind })
      try {
        const img = scene.add.image(item.x, item.y - markerLiftPx(item.kind), key, frame)
        img.setScale?.(ART_SPRITE_SCALE)
        img.setOrigin?.(0.5, 1)
        img.setDepth?.(item.y + 2)
        markers.set(item.id, img)
      } catch {
        // Atlas frame missing: proximity still works without art.
      }
    }
  }

  let promptSprite: InteractGo | null = null
  let chip: InteractGo | null = null
  if (scene.add?.text) {
    promptSprite = scene.add.text(0, 0, "E", {
      fontFamily: "Plus Jakarta Sans, system-ui, sans-serif",
      fontSize: "14px",
      color: "#ffe7b8",
      backgroundColor: "#1a1410",
      padding: { x: 6, y: 2 },
    })
    promptSprite.setOrigin?.(0.5, 1)
    promptSprite.setDepth?.(10_000)
    promptSprite.setVisible?.(false)
  }

  let current: Interactable | null = null
  let promptState: InteractPromptState = {
    visible: false,
    verb: "Talk",
    desktopKey: "E",
    mobile,
    x: 0,
    y: 0,
    kind: null,
    markerFrame: null,
  }

  const fire = async (item: Interactable) => {
    if (item.kind === "npc" || item.kind === "quest_giver") {
      const ctx = commitNpcTalk({
        npcId: canonicalNpcId(item.npcId ?? item.id),
        mapId: handlers.mapId ?? "",
        locationId: item.area || handlers.locationId || "",
        memory: handlers.storyMemory,
        hotspotId: item.hotspotId,
      })
      await handlers.onTalk(Object.assign(ctx, { npcId: ctx.npc_id }))
      return
    }
    if (item.kind === "door") {
      await handlers.onDoor({
        target_map: item.targetMap ?? "",
        target_spawn: item.targetSpawn ?? "",
        locked: Boolean(item.locked),
        label: item.label,
        hotspotId: item.hotspotId,
      })
      return
    }
    if (item.kind === "travel") {
      await handlers.onTravel({
        target_map: item.targetMap ?? "",
        target_spawn: item.targetSpawn ?? "",
        label: item.label,
        hotspotId: item.hotspotId,
      })
      return
    }
    if (item.kind === "sign") {
      await handlers.onSign(item.text ?? item.label)
      return
    }
    if (item.kind === "chest") {
      let opened = true
      try {
        const result = await handlers.onChest({
          loot_id: item.lootId ?? item.id,
          once: item.once !== false,
          chestId: item.id,
        })
        if (result === false) opened = false
      } catch {
        opened = false
      }
      if (opened && item.once !== false) {
        openedOnce.add(item.id)
        const idx = items.findIndex((row) => row.id === item.id)
        if (idx >= 0) items.splice(idx, 1)
        markers.get(item.id)?.setVisible?.(false)
        current = null
      }
      return
    }
    await handlers.onHotspot(item.hotspotId ?? item.id)
  }

  const ensureChip = (verb: PromptVerb, x: number, y: number) => {
    if (!mobile || !scene.add) return
    const tap = Math.max(MIN_UI_TAP_TARGET_CSS_PX, 44)
    if (!chip && scene.add.container && scene.add.rectangle && scene.add.text) {
      const bg = scene.add.rectangle(0, 0, Math.max(tap, 72), tap, 0x1a1410, 0.92)
      bg.setStrokeStyle?.(2, 0xf2be72)
      const label = scene.add.text(0, 0, verb, {
        fontFamily: "Plus Jakarta Sans, system-ui, sans-serif",
        fontSize: "15px",
        color: "#f6ecdc",
      })
      label.setOrigin?.(0.5)
      chip = scene.add.container(x, y, [bg, label])
      chip.setDepth?.(10_001)
      chip.setSize?.(Math.max(tap, 72), tap)
      chip.setInteractive?.({ useHandCursor: true })
      chip.on?.("pointerup", () => {
        void handle.trigger()
      })
    }
    if (chip) {
      chip.setPosition?.(x, y - 36)
      chip.setVisible?.(true)
      const text = chip.list?.find((c) => (c as { setText?: (value: string) => void }).setText) as
        | { setText?: (value: string) => void }
        | undefined
      text?.setText?.(verb)
    }
  }

  const syncNpcFeet = () => {
    const actors = scene.world2dNpcActors
    if (!actors?.length) return
    for (const item of items) {
      if (item.kind !== "npc" && item.kind !== "quest_giver") continue
      const actor = actors.find((row) => npcIdsEquivalent(row.npcId, item.npcId ?? item.id))
      if (!actor) continue
      item.x = actor.x
      item.y = actor.y
      const marker = markers.get(item.id)
      marker?.setPosition?.(item.x, item.y - markerLiftPx(item.kind))
    }
  }

  const playerTile = (player: { x: number; y: number }) => ({
    col: Math.floor(player.x / 32),
    row: Math.floor((player.y - 1) / 32),
  })

  const handle: CreateInteractionsHandle = {
    update(player) {
      syncNpcFeet()
      const live = items.filter((item) => !openedOnce.has(item.id))
      const tile = playerTile(player)
      const standing = live.find((item) => {
        if (item.kind !== "door" && item.kind !== "travel") return false
        const standX = item.standTileX ?? item.tileX
        const standY = item.standTileY ?? item.tileY
        return standX === tile.col && standY === tile.row
      })
      const people = live.filter((item) => item.kind === "npc" || item.kind === "quest_giver")
      const person = nearestInRange(people, player, INTERACT_RANGE_PX)
      const hit = standing
        ? { actor: standing, distancePx: 0 }
        : person ?? nearestInRange(live, player, INTERACT_RANGE_PX)
      current = hit?.actor ?? null
      if (!current) {
        promptState = { ...promptState, visible: false, kind: null, markerFrame: null }
        promptSprite?.setVisible?.(false)
        chip?.setVisible?.(false)
        return
      }
      const verb = promptVerbFor(current.kind, current.locked)
      const frame = markerFrameFor(current, {
        night,
        questKind:
          current.kind === "quest_giver" && current.npcId
            ? questMarkerKindForNpc(handlers.storyMemory, current.npcId)
            : null,
      })
      promptState = {
        visible: true,
        verb,
        desktopKey: "E",
        mobile,
        x: current.x,
        y: current.y,
        kind: current.kind,
        markerFrame: frame,
      }
      if (mobile) {
        promptSprite?.setVisible?.(false)
        ensureChip(verb, current.x, current.y)
      } else if (promptSprite) {
        chip?.setVisible?.(false)
        promptSprite.setPosition?.(current.x, current.y - 52)
        promptSprite.setVisible?.(true)
      }
    },
    async trigger() {
      if (!current) return
      await fire(current)
    },
    prompt() {
      return promptState
    },
    nearest() {
      return current
    },
  }

  return handle
}

export function queueMarkerLoads(load: { atlas: (key: string, png: string, json: string) => void }): void {
  load.atlas(SLICE_MARKERS_ATLAS_KEY, SLICE_MARKERS_ATLAS_PNG, SLICE_MARKERS_ATLAS_JSON)
}
