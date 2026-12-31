import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"
import { getLevelDef } from "@/lib/world3d/levels/catalog"
import { resolveModelId } from "@/lib/world3d/actors/registry"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { npcDefinitionById, npcDefinitionByName } from "@/lib/world/npc-cast"
import type {
  ActorSpec,
  Exit,
  Hotspot,
  HotspotKind,
  LevelDef,
  TimeOfDay,
  Vec3,
  Weather,
} from "@/lib/world3d/types"

const GROUND = 20

export function worldTimeOfDay(raw: string | undefined | null): TimeOfDay {
  const time = (raw ?? "").trim().toLowerCase()
  if (time === "dawn") return "dawn"
  if (time === "dusk" || time === "evening") return "dusk"
  if (time === "night" || time === "midnight") return "night"
  return "day"
}

export function worldWeather(raw: string | undefined | null): Weather {
  const weather = (raw ?? "").trim().toLowerCase()
  if (weather === "fog" || weather === "rain" || weather === "storm") return weather
  return "clear"
}

export function groundPoint(x: number, y: number): Vec3 {
  return [x * GROUND - GROUND / 2, 0, y * GROUND - GROUND / 2]
}

function hotspotKind(hotspot: ExploreHotspot): HotspotKind {
  if (hotspot.type === "npc") return "npc"
  if (hotspot.type === "loot") return "item"
  if (hotspot.type === "door") return "door"
  return "examine"
}

function hotspotPoint(hotspot: ExploreHotspot): { x: number; y: number } {
  if (hotspot.mobile) return hotspot.mobile
  if (hotspot.standAt) return hotspot.standAt
  if (hotspot.shape.kind === "circle") return { x: hotspot.shape.x, y: hotspot.shape.y }
  return { x: hotspot.shape.x + hotspot.shape.w / 2, y: hotspot.shape.y + hotspot.shape.h / 2 }
}

function canonicalId(value: string | undefined | null): string {
  return (value ?? "").trim().replaceAll("_", "-")
}

function greyboxLevelFromScene(input: {
  scene: ExploreScene | undefined
  locationId: string
  locationLabel: string
  timeOfDay: string
  weather: string
  talk?: StageTalkTarget[]
}): LevelDef {
  const scene = input.scene
  const spawn = scene?.spawns.default ?? { x: 0.5, y: 0.7 }
  const hotspots: Hotspot[] = (scene?.hotspots ?? []).map((hotspot) => {
    const point = hotspotPoint(hotspot)
    return {
      id: hotspot.id,
      kind: hotspotKind(hotspot),
      refId: hotspot.refId ?? hotspot.id,
      label: hotspot.label,
      position: groundPoint(point.x, point.y),
      radius: 1.2,
    }
  })
  for (const talk of input.talk ?? []) {
    if (hotspots.some((row) => row.id === talk.hotspotId)) continue
    hotspots.push({
      id: talk.hotspotId,
      kind: "npc",
      refId: talk.npcId,
      label: talk.name,
      position: groundPoint(0.5, 0.62),
      radius: 1.2,
    })
  }
  const exits: Exit[] = (scene?.exits ?? []).map((exit) => {
    const door = scene?.hotspots.find((hotspot) => hotspot.id === exit.hotspotId)
    const point = door ? hotspotPoint(door) : exit.arriveAt
    return {
      id: exit.hotspotId,
      toLocationId: exit.to,
      label: exit.label,
      position: groundPoint(point.x, point.y),
      radius: 1.4,
    }
  })
  return {
    locationId: scene?.locationId ?? input.locationId.replaceAll("_", "-"),
    name: input.locationLabel,
    ground: { size: [GROUND, GROUND] },
    props: [],
    spawn: groundPoint(spawn.x, spawn.y),
    exits,
    hotspots,
    ambient: {
      defaultTime: worldTimeOfDay(input.timeOfDay),
      defaultWeather: worldWeather(input.weather),
    },
    bounds: { min: [-GROUND / 2, 0, -GROUND / 2], max: [GROUND / 2, 4, GROUND / 2] },
  }
}

export function worldLevelFromScene(input: {
  scene: ExploreScene | undefined
  locationId: string
  locationLabel: string
  timeOfDay: string
  weather: string
  talk?: StageTalkTarget[]
}): LevelDef {
  const authored =
    getLevelDef(input.locationId) ??
    getLevelDef(input.scene?.locationId ?? "") ??
    undefined
  if (authored) {
    return {
      ...authored,
      name: input.locationLabel || authored.name,
      ambient: {
        ...authored.ambient,
        defaultTime: worldTimeOfDay(input.timeOfDay),
        defaultWeather: worldWeather(input.weather),
      },
    }
  }
  return greyboxLevelFromScene(input)
}

export function playerModelId(characterClass?: string | null): string {
  const cls = (characterClass ?? "fighter").trim().toLowerCase().replaceAll(" ", "-")
  return resolveModelId(cls.startsWith("player.") ? cls : `player.${cls}`)
}

export function npcModelId(npcId: string): string {
  const raw = npcId.trim()
  const hyphen = canonicalId(raw)
  const under = raw.replaceAll("-", "_")
  for (const candidate of [raw, hyphen, under, `npc.${hyphen}`, `npc.${under}`]) {
    const resolved = resolveModelId(candidate)
    if (resolved !== "player.fighter") return resolved
  }
  return "npc.townsfolk.merchant"
}

export function enemyModelId(enemyId: string | undefined | null): string {
  const id = (enemyId ?? "dock-thug").trim()
  if (id.includes("skeleton")) return resolveModelId(id.startsWith("enemy.") ? id : `enemy.${id}`)
  return resolveModelId(id.includes("thug") || id.includes("dock") ? "enemy.dock-thug" : id)
}

function castKey(value: string): string {
  const raw = value.trim()
  if (!raw) return ""
  const byId = npcDefinitionById(raw) ?? npcDefinitionById(raw.replaceAll("-", "_"))
  if (byId) return byId.id
  const byName = npcDefinitionByName(raw)
  if (byName) return byName.id
  try {
    return resolveCastNpcId(raw.replaceAll("-", "_"))
  } catch {
    return canonicalId(raw)
  }
}

function npcDisplayName(npcId: string, fallback: string): string {
  const named =
    npcDefinitionById(npcId)?.name ??
    npcDefinitionById(npcId.replaceAll("-", "_"))?.name ??
    npcDefinitionByName(fallback)?.name ??
    npcDefinitionByName(npcId)?.name
  if (named) return named
  const pretty = (fallback || npcId).replaceAll("-", " ").replaceAll("_", " ").trim()
  return pretty.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function npcIdsMatch(a: string, b: string): boolean {
  if (!a || !b) return false
  if (canonicalId(a) === canonicalId(b)) return true
  if (a.replaceAll("-", "_") === b.replaceAll("-", "_")) return true
  const left = castKey(a)
  const right = castKey(b)
  if (left && right && left === right) return true
  try {
    return resolveCastNpcId(a) === resolveCastNpcId(b)
  } catch {
    return false
  }
}

function hotspotForNpc(level: LevelDef, npcId: string, hotspotId?: string): Hotspot | undefined {
  return (
    level.hotspots.find((row) => hotspotId && row.id === hotspotId) ??
    level.hotspots.find((row) => row.kind === "npc" && npcIdsMatch(row.refId, npcId)) ??
    level.hotspots.find((row) => row.kind === "npc" && npcIdsMatch(row.id, npcId))
  )
}

function pointOnLevel(level: LevelDef, x: number, y: number): Vec3 {
  const [width, depth] = level.ground.size
  return [x * width - width / 2, 0, y * depth - depth / 2]
}

function presentMatch(present: string[] | undefined, npcId: string, name: string): boolean {
  if (!present?.length) return true
  return present.some(
    (token) => npcIdsMatch(token, npcId) || token.trim().toLowerCase() === name.trim().toLowerCase(),
  )
}

export type WorldPartyMember = {
  id: string
  name: string
  characterClass?: string | null
}

export function worldActorsFromScene(input: {
  scene: ExploreScene | undefined
  playerName: string
  talk?: StageTalkTarget[]
  locationId?: string
  locationLabel?: string
  playerClass?: string | null
  party?: WorldPartyMember[]
  present?: string[]
  timeOfDay?: string
  weather?: string
  hideEnemies?: boolean
}): ActorSpec[] {
  const level = worldLevelFromScene({
    scene: input.scene,
    locationId: input.locationId ?? input.scene?.locationId ?? "loc-harbor-docks",
    locationLabel: input.locationLabel ?? input.scene?.locationId ?? "Harbor",
    timeOfDay: input.timeOfDay ?? "day",
    weather: input.weather ?? "clear",
    talk: input.talk,
  })
  const spawn = level.spawn
  const actors: ActorSpec[] = [
    {
      id: "player",
      kind: "player",
      modelId: playerModelId(input.playerClass),
      displayName: input.playerName || "Hero",
      position: spawn,
      anim: "idle",
    },
  ]
  const seen = new Set<string>(["player"])

  for (const [index, member] of (input.party ?? []).entries()) {
    if (!member.id || seen.has(member.id)) continue
    seen.add(member.id)
    actors.push({
      id: member.id,
      kind: "npc",
      modelId: playerModelId(member.characterClass),
      displayName: member.name,
      position: [spawn[0] + 1.35 * (index + 1), spawn[1], spawn[2] + 0.55],
      facing: Math.PI,
      anim: "idle",
    })
  }

  const addNpc = (npcId: string, name: string, hotspotId?: string, fallback?: Vec3) => {
    const id = castKey(npcId) || castKey(name) || npcId || hotspotId || name
    if (!id || seen.has(id) || seen.has(canonicalId(id))) return
    const talked = (input.talk ?? []).some((row) => npcIdsMatch(row.npcId, npcId))
    const spawnRowForGate = input.scene?.npcSpawns.find((row) => npcIdsMatch(row.npcId, npcId))
    const gateBand = input.timeOfDay?.trim().toLowerCase()
    const scheduledHere = Boolean(
      spawnRowForGate &&
        (!spawnRowForGate.schedule ||
          (gateBand &&
            gateBand in spawnRowForGate.schedule &&
            spawnRowForGate.schedule[gateBand as keyof typeof spawnRowForGate.schedule])),
    )
    if (!talked && !scheduledHere && !presentMatch(input.present, npcId, name)) {
      return
    }
    seen.add(id)
    seen.add(canonicalId(id))
    const hotspot = hotspotForNpc(level, npcId, hotspotId) ?? hotspotForNpc(level, name, hotspotId)
    const spawnRow = input.scene?.npcSpawns.find((row) => npcIdsMatch(row.npcId, npcId))
    const band = input.timeOfDay?.trim().toLowerCase()
    const scheduled =
      spawnRow?.schedule && band && band in spawnRow.schedule
        ? spawnRow.schedule[band as keyof typeof spawnRow.schedule]
        : undefined
    const scenePoint =
      scheduled && typeof scheduled === "object"
        ? pointOnLevel(level, scheduled.x, scheduled.y)
        : spawnRow
          ? pointOnLevel(level, spawnRow.at.x, spawnRow.at.y)
          : undefined
    actors.push({
      id,
      kind: "npc",
      modelId: npcModelId(npcId),
      displayName: npcDisplayName(npcId, name || npcId),
      position:
        hotspot?.position ??
        scenePoint ??
        fallback ?? [spawn[0] - 1.5, spawn[1], spawn[2] + 0.85],
      facing: Math.PI,
      anim: "idle",
    })
  }

  for (const talk of input.talk ?? []) {
    addNpc(talk.npcId, talk.name, talk.hotspotId)
  }

  for (const spawnRow of input.scene?.npcSpawns ?? []) {
    const talk = (input.talk ?? []).find((row) => npcIdsMatch(row.npcId, spawnRow.npcId))
    addNpc(
      spawnRow.npcId,
      talk?.name ?? npcDisplayName(spawnRow.npcId, spawnRow.npcId),
      talk?.hotspotId,
      pointOnLevel(level, spawnRow.at.x, spawnRow.at.y),
    )
  }

  for (const token of input.present ?? []) {
    const talk = (input.talk ?? []).find(
      (row) => npcIdsMatch(row.npcId, token) || row.name.toLowerCase() === token.toLowerCase(),
    )
    addNpc(talk?.npcId ?? token, talk?.name ?? npcDisplayName(token, token), talk?.hotspotId)
  }

  if (!input.hideEnemies) {
    for (const enemy of input.scene?.combat?.enemySpawns ?? []) {
      if (seen.has(enemy.enemyId)) continue
      seen.add(enemy.enemyId)
      actors.push({
        id: enemy.enemyId,
        kind: "enemy",
        modelId: enemyModelId(enemy.enemyId),
        displayName: enemy.enemyId
          .replaceAll("-", " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase()),
        position: pointOnLevel(level, enemy.at.x, enemy.at.y),
        anim: "idle",
      })
    }
  }

  return actors
}
