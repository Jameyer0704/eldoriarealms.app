import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"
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

export function worldLevelFromScene(input: {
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

export function worldActorsFromScene(input: {
  scene: ExploreScene | undefined
  playerName: string
  talk?: StageTalkTarget[]
}): ActorSpec[] {
  const spawn = input.scene?.spawns.default ?? { x: 0.5, y: 0.7 }
  const actors: ActorSpec[] = [
    {
      id: "player",
      kind: "player",
      modelId: "player",
      displayName: input.playerName || "Hero",
      position: groundPoint(spawn.x, spawn.y),
      anim: "idle",
    },
  ]
  const seen = new Set<string>(["player"])
  for (const spawnRow of input.scene?.npcSpawns ?? []) {
    if (seen.has(spawnRow.npcId)) continue
    seen.add(spawnRow.npcId)
    actors.push({
      id: spawnRow.npcId,
      kind: "npc",
      modelId: spawnRow.npcId,
      displayName: spawnRow.npcId,
      position: groundPoint(spawnRow.at.x, spawnRow.at.y),
      facing: spawnRow.facing === "left" ? Math.PI : 0,
      anim: "idle",
    })
  }
  for (const talk of input.talk ?? []) {
    if (seen.has(talk.npcId)) continue
    seen.add(talk.npcId)
    actors.push({
      id: talk.npcId,
      kind: "npc",
      modelId: talk.npcId,
      displayName: talk.name,
      position: groundPoint(0.5, 0.62),
      anim: "idle",
    })
  }
  for (const enemy of input.scene?.combat?.enemySpawns ?? []) {
    if (seen.has(enemy.enemyId)) continue
    seen.add(enemy.enemyId)
    actors.push({
      id: enemy.enemyId,
      kind: "enemy",
      modelId: enemy.enemyId,
      displayName: enemy.enemyId.replaceAll("-", " "),
      position: groundPoint(enemy.at.x, enemy.at.y),
      anim: "idle",
    })
  }
  return actors
}
