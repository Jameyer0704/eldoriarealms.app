import type { SceneStageCombat, SceneStageSpeaker } from "@/components/stage/types"
import type { StageHotspotInput } from "@/lib/art/stage-hotspots"
import { resolveStagePortrait } from "@/lib/art/stage-portraits"
import {
  conditionsForLocation,
  filterHotspotsForView,
} from "@/lib/game/explore/conditions"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { locationById, resolveLocationId, type LocationId } from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"
import type { StoryMemory } from "@/lib/game/story-memory"
import { readWorldClock } from "@/lib/game/world-clock"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { castLeadById } from "@/lib/world/cast/leads"
import { enemyTemplateFromScene } from "@/lib/game/play/combat-bridge"
import type { Enemy } from "@/lib/types"

export type StageTalkTarget = {
  hotspotId: string
  npcId: string
  name: string
}

const HOTSPOT_RANK: Record<string, number> = {
  npc: 0,
  loot: 1,
  door: 2,
  object: 3,
  container: 4,
  shop: 5,
  enemy: 6,
}

export function playLocationId(
  memory: Record<string, unknown> | null | undefined,
  playerLocation: string,
): LocationId | undefined {
  return resolveExploreBoardLocationId(memory, playerLocation) ?? resolveLocationId(playerLocation)
}

export function playPlaceLabel(locationId: string | undefined, fallback: string): string {
  if (!locationId) return placeLabel(fallback)
  try {
    const row = locationById(locationId as LocationId)
    return placeLabel(row.stop ?? row.name)
  } catch {
    return placeLabel(fallback)
  }
}

/** Look A floats the story over the lower stage. Keep chips in the open scene. */
export const PLAY_HUD_HOTSPOT_MAX_Y = 0.46

export function liftHotspotsAbovePlayHud(hotspots: StageHotspotInput[]): StageHotspotInput[] {
  return hotspots.map((hotspot) => {
    if (hotspot.y == null) return hotspot
    const unit = hotspot.y > 1 ? hotspot.y / 100 : hotspot.y
    if (unit <= PLAY_HUD_HOTSPOT_MAX_Y) return hotspot
    return { ...hotspot, y: PLAY_HUD_HOTSPOT_MAX_Y }
  })
}

export function stageHotspotsFromScene(input: {
  scene: ExploreScene | undefined
  memory: Record<string, unknown> | null | undefined
  allowMature: boolean
}): { hotspots: StageHotspotInput[]; talk: StageTalkTarget[] } {
  const scene = input.scene
  if (!scene) return { hotspots: [], talk: [] }
  const ctx = conditionsForLocation(scene, input.memory, input.allowMature)
  const visible = [...filterHotspotsForView(scene, ctx)].sort(
    (a, b) => (HOTSPOT_RANK[a.type] ?? 9) - (HOTSPOT_RANK[b.type] ?? 9),
  )
  const talk: StageTalkTarget[] = []
  const hotspots: StageHotspotInput[] = []

  for (const hotspot of visible) {
    if (hotspots.length >= 5) break
    const point = hotspot.mobile ?? hotspot.standAt ?? shapeCenter(hotspot)
    if (hotspot.type === "npc") {
      const npcId = hotspot.refId ?? hotspot.id
      talk.push({ hotspotId: hotspot.id, npcId, name: hotspot.label })
    }
    hotspots.push({
      id: hotspot.id,
      label: hotspot.label,
      kind: hotspotKind(hotspot),
      x: point.x,
      y: point.y,
      locked: Boolean(hotspot.lockedWhen),
    })
  }

  for (const extra of scheduledTalkTargets(input.memory, scene.locationId, ctx.time, talk)) {
    if (talk.some((row) => resolveCastNpcId(row.npcId) === resolveCastNpcId(extra.npcId))) continue
    talk.push(extra)
    if (hotspots.length < 5) {
      hotspots.push({
        id: extra.hotspotId,
        label: extra.name,
        kind: "npc",
        x: 0.5,
        y: 0.62,
      })
    } else {
      const replaceAt = hotspots.findIndex((row) => row.kind !== "npc")
      if (replaceAt >= 0) {
        hotspots[replaceAt] = {
          id: extra.hotspotId,
          label: extra.name,
          kind: "npc",
          x: 0.5,
          y: 0.62,
        }
      }
    }
  }

  const enemy = enemyTemplateFromScene(scene, input.memory, 1)
  if (enemy && !hotspots.some((row) => row.id === `fight-${enemy.id}`)) {
    const spawn = scene.combat?.enemySpawns?.[0]?.at
    const fight = {
      id: `fight-${enemy.id}`,
      label: enemy.name,
      kind: "hotspot" as const,
      x: spawn?.x ?? 0.18,
      y: spawn?.y ?? 0.7,
    }
    if (hotspots.length < 5) hotspots.push(fight)
    else {
      const replaceAt = hotspots.findIndex((row) => row.kind !== "npc")
      if (replaceAt >= 0) hotspots[replaceAt] = fight
    }
  }

  return { hotspots, talk }
}

export function stageSpeakerFromMemory(
  memory: StoryMemory | null,
  talk: StageTalkTarget | null,
): SceneStageSpeaker | null {
  if (talk) {
    const portrait = resolveStagePortrait(talk.npcId, "neutral", talk.name)
    return { id: talk.npcId, name: talk.name, mood: portrait.mood, side: "left" }
  }
  const present = memory?.scene.present?.[0]
  if (!present) return null
  const npc = memory?.npcs.find((row) => row.id === present || row.name === present)
  const name = npc?.name ?? present
  const id = npc?.id ?? present
  return { id, name, mood: "neutral", side: "left" }
}

export function stageCombatFromEnemy(enemy: Enemy | undefined): SceneStageCombat | null {
  if (!enemy || enemy.current_hp <= 0) return null
  return {
    name: enemy.name,
    enemyId: enemy.name,
    hp: enemy.current_hp,
    maxHp: enemy.max_hp,
  }
}

function hotspotKind(hotspot: ExploreHotspot): StageHotspotInput["kind"] {
  if (hotspot.type === "npc") return "npc"
  if (hotspot.type === "door") return "exit"
  if (hotspot.type === "loot" || hotspot.type === "object" || hotspot.type === "container") return "inspect"
  return "hotspot"
}

function shapeCenter(hotspot: ExploreHotspot): { x: number; y: number } {
  if (hotspot.shape.kind === "circle") return { x: hotspot.shape.x, y: hotspot.shape.y }
  return { x: hotspot.shape.x + hotspot.shape.w / 2, y: hotspot.shape.y + hotspot.shape.h / 2 }
}

function scheduledTalkTargets(
  memory: Record<string, unknown> | null | undefined,
  locationId: string,
  time: string,
  existing: StageTalkTarget[],
): StageTalkTarget[] {
  const present = Array.isArray((memory as { scene?: { present?: unknown } } | null)?.scene?.present)
    ? ((memory as { scene: { present: unknown[] } }).scene.present.filter(
        (row): row is string => typeof row === "string",
      ) as string[])
    : []
  const extras: StageTalkTarget[] = []
  const seen = new Set(existing.map((row) => resolveCastNpcId(row.npcId)))
  const candidates = new Set<string>(present)
  const here = locationId.replaceAll("_", "-")
  if (here === "loc-harbor-docks") candidates.add("nerissa_tide")

  for (const lead of ["ysra_venn", "orren_vale", "miri_lark", "cael_maren", "nerissa_tide"]) {
    if (scheduleMatches(lead, locationId, time)) candidates.add(lead)
  }

  for (const token of candidates) {
    const def = npcDefinitionById(token)
    const id = def?.id ?? resolveCastNpcId(token)
    if (!id || seen.has(id)) continue
    const scheduledHere = scheduleMatches(id, locationId, time)
    const namedPresent = present.includes(token) || (def ? present.includes(def.name) : false)
    const harborNerissa = id === "nerissa_tide" && here === "loc-harbor-docks"
    if (!scheduledHere && !namedPresent && !harborNerissa) continue
    seen.add(id)
    extras.push({
      hotspotId: `talk-${id}`,
      npcId: id,
      name: def?.name ?? token,
    })
  }
  return extras
}

function scheduleMatches(npcId: string, locationId: string, time: string): boolean {
  const lead = castLeadById(resolveCastNpcId(npcId))
  const schedule = lead?.schedule
  if (!schedule?.length) return false
  const here = locationId.replaceAll("_", "-")
  return schedule.some((entry) => {
    const loc = entry.locationId.replaceAll("_", "-")
    if (loc !== here && loc !== locationId) return false
    return bandsInclude(entry.bands, time)
  })
}

function bandsInclude(bands: string, time: string): boolean {
  const text = bands.toLowerCase()
  const band = time.trim().toLowerCase()
  if (text.includes(band)) return true
  if (band === "dusk" && text.includes("evening")) return true
  if ((band === "dawn" || band === "night") && /dawn\s*\/\s*night/.test(text)) return true
  if (text.includes("dawn–dusk") || text.includes("dawn-dusk")) {
    return band === "dawn" || band === "morning" || band === "afternoon" || band === "dusk"
  }
  return false
}

export function clockFromMemory(memory: Record<string, unknown> | null | undefined) {
  return readWorldClock(memory ?? {})
}
