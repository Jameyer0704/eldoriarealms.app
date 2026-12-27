import { LOGICAL_TILE_PX } from "@/lib/world2d/constants"
import { parseMapObjects, type TiledMapObject } from "@/lib/world2d/player/transitions"

export type NpcActorState = {
  npcId: string
  x: number
  y: number
  homeX: number
  homeY: number
  behavior: "idle" | "wander" | "patrol"
  radiusPx: number
  path: Array<{ x: number; y: number }>
  phase: number
  facing: "left" | "right" | "down" | "up"
  moving: boolean
  sprite?: NpcSpriteLike
}

type NpcSpriteLike = {
  x: number
  y: number
  setPosition?: (x: number, y: number) => unknown
  setDepth?: (depth: number) => unknown
  setFlipX?: (flip: boolean) => unknown
}

type HostNpcActor = {
  sprite: NpcSpriteLike
  zone?: { setPosition?: (x: number, y: number) => unknown }
  pin?: { setPosition?: (x: number, y: number) => unknown } | null
  snapshot?: { npcId: string; x: number; y: number }
}

type NpcSceneLike = {
  add?: {
    sprite?: (x: number, y: number, texture?: string, frame?: number) => NpcSpriteLike
  }
  npcActors?: Map<string, HostNpcActor>
}

function propValue(obj: TiledMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((p) => p.name === name)?.value
  return props[name]
}

function parsePath(raw: unknown): Array<{ x: number; y: number }> {
  if (typeof raw !== "string" || !raw.trim()) return []
  return raw.split(";").flatMap((pair) => {
    const [x, y] = pair.split(",").map((part) => Number(part.trim()))
    if (!Number.isFinite(x) || !Number.isFinite(y)) return []
    return [{ x: x * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2, y: y * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2 }]
  })
}

function faceToward(actor: NpcActorState, player: { x: number; y: number }) {
  const dx = player.x - actor.x
  const dy = player.y - actor.y
  if (Math.abs(dx) > Math.abs(dy)) actor.facing = dx < 0 ? "left" : "right"
  else actor.facing = dy < 0 ? "up" : "down"
  actor.sprite?.setFlipX?.(actor.facing === "left")
}

function faceTravel(actor: NpcActorState, dx: number, dy: number) {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    actor.moving = false
    return
  }
  actor.moving = true
  if (Math.abs(dx) > Math.abs(dy)) actor.facing = dx < 0 ? "left" : "right"
  else actor.facing = dy < 0 ? "up" : "down"
}

function placeActor(actor: NpcActorState, host?: HostNpcActor) {
  const sprite = host?.sprite ?? actor.sprite
  if (!sprite) return
  sprite.setPosition?.(actor.x, actor.y)
  sprite.x = actor.x
  sprite.y = actor.y
  sprite.setDepth?.(actor.y)
  host?.zone?.setPosition?.(actor.x, actor.y - 12)
  host?.pin?.setPosition?.(actor.x, actor.y - 28)
}

export function spawnNpcs(scene: unknown, map: unknown, objects: unknown) {
  const npcScene = (scene ?? {}) as NpcSceneLike
  const raw = Array.isArray(objects) ? (objects as TiledMapObject[]) : []
  const tilewidth =
    map && typeof map === "object" && "tilewidth" in map && typeof map.tilewidth === "number"
      ? map.tilewidth
      : LOGICAL_TILE_PX
  const parsed = parseMapObjects(raw, { tilewidth, scale: tilewidth === 64 ? 0.5 : 1 })
  const actors: NpcActorState[] = parsed.npcs.map((npc, index) => {
    const source = raw.find(
      (obj) => String(propValue(obj, "npcId") ?? propValue(obj, "npc_id") ?? "") === npc.npcId,
    )
    const behaviorRaw = String(propValue(source ?? { x: 0, y: 0 }, "behavior") ?? "wander")
    const behavior = behaviorRaw === "idle" || behaviorRaw === "patrol" ? behaviorRaw : "wander"
    const radiusTiles = Number(propValue(source ?? { x: 0, y: 0 }, "radius_tiles") ?? 2)
    const sprite =
      npcScene.npcActors?.has(npc.npcId) || !npcScene.add?.sprite
        ? undefined
        : npcScene.add.sprite(npc.x, npc.y)
    sprite?.setDepth?.(npc.y)
    return {
      npcId: npc.npcId,
      x: npc.x,
      y: npc.y,
      homeX: npc.x,
      homeY: npc.y,
      behavior,
      radiusPx: Math.max(1, radiusTiles) * LOGICAL_TILE_PX,
      path: parsePath(propValue(source ?? { x: 0, y: 0 }, "path")),
      phase: index * 0.7,
      facing: "down",
      moving: false,
      sprite,
    }
  })

  if (actors.length === 0 && npcScene.npcActors) {
    for (const [npcId, host] of npcScene.npcActors) {
      actors.push({
        npcId,
        x: host.sprite.x,
        y: host.sprite.y,
        homeX: host.sprite.x,
        homeY: host.sprite.y,
        behavior: "wander",
        radiusPx: 2 * LOGICAL_TILE_PX,
        path: [],
        phase: actors.length * 0.7,
        facing: "down",
        moving: false,
      })
    }
  }

  return {
    update(dt: number, player: { x: number; y: number }) {
      const step = Math.max(0, dt) / 1000
      if (npcScene.npcActors) {
        for (const [npcId, host] of npcScene.npcActors) {
          if (actors.some((actor) => actor.npcId === npcId)) continue
          actors.push({
            npcId,
            x: host.sprite.x,
            y: host.sprite.y,
            homeX: host.snapshot?.x ?? host.sprite.x,
            homeY: host.snapshot?.y ?? host.sprite.y,
            behavior: "wander",
            radiusPx: 2 * LOGICAL_TILE_PX,
            path: [],
            phase: actors.length * 0.7,
            facing: "down",
            moving: false,
          })
        }
      }
      for (const actor of actors) {
        actor.phase += step
        const host = npcScene.npcActors?.get(actor.npcId)
        if (host && actor.homeX === actor.x && actor.homeY === actor.y) {
          actor.homeX = host.snapshot?.x ?? host.sprite.x
          actor.homeY = host.snapshot?.y ?? host.sprite.y
        }
        const prevX = actor.x
        const prevY = actor.y
        if (actor.behavior === "patrol" && actor.path.length > 1) {
          const span = actor.path.length
          const idx = Math.floor(actor.phase) % span
          const next = actor.path[(idx + 1) % span]!
          const cur = actor.path[idx]!
          const t = actor.phase - Math.floor(actor.phase)
          actor.x = cur.x + (next.x - cur.x) * t
          actor.y = cur.y + (next.y - cur.y) * t
        } else if (actor.behavior !== "idle") {
          actor.x = actor.homeX + Math.sin(actor.phase) * Math.min(actor.radiusPx, 24)
          actor.y = actor.homeY + Math.cos(actor.phase * 0.8) * Math.min(actor.radiusPx, 16)
        }
        faceTravel(actor, actor.x - prevX, actor.y - prevY)
        const nearPlayer = Math.hypot(player.x - actor.x, player.y - actor.y) <= 72
        if (nearPlayer && !actor.moving) faceToward(actor, player)
        placeActor(actor, host)
      }
    },
    actors() {
      return actors
    },
    nearest(player: { x: number; y: number }, rangePx: number) {
      let best: NpcActorState | null = null
      let bestD = rangePx
      for (const actor of actors) {
        const d = Math.hypot(player.x - actor.x, player.y - actor.y)
        if (d <= bestD) {
          bestD = d
          best = actor
        }
      }
      return best
    },
  }
}
