import type { TimeOfDay, WorldClock } from "@/lib/game/world-clock"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { tileCenterPx } from "@/lib/world2d/collision-grid"

export const RIVERVALE_SLICE_NPC_IDS = ["kael-thornmantle", "gran-hesk", "tomas-briar"] as const

export type NpcPlaceKind = "home" | "work" | "tavern"

export type NpcScheduleSlot = {
  npcId: string
  place: NpcPlaceKind
  locationId: string
  tileX: number
  tileY: number
  zoneRadiusTiles: number
}

type BandMap = Partial<Record<TimeOfDay, Omit<NpcScheduleSlot, "npcId">>>

const RIVERVALE_SCHEDULES: Record<string, BandMap> = {
  "kael-thornmantle": {
    dawn: { place: "work", locationId: "loc-lantern-bridge", tileX: 34, tileY: 16, zoneRadiusTiles: 3 },
    morning: { place: "work", locationId: "loc-lantern-bridge", tileX: 34, tileY: 16, zoneRadiusTiles: 3 },
    afternoon: { place: "work", locationId: "loc-lantern-bridge", tileX: 34, tileY: 16, zoneRadiusTiles: 3 },
    dusk: { place: "work", locationId: "loc-lantern-bridge", tileX: 34, tileY: 16, zoneRadiusTiles: 3 },
    night: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
  },
  "gran-hesk": {
    dawn: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
    morning: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
    afternoon: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
    dusk: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
    night: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 61, tileY: 30, zoneRadiusTiles: 2 },
  },
  "tomas-briar": {
    dawn: { place: "work", locationId: "loc-hesk-orchard", tileX: 28, tileY: 43, zoneRadiusTiles: 3 },
    morning: { place: "work", locationId: "loc-hesk-orchard", tileX: 28, tileY: 43, zoneRadiusTiles: 3 },
    afternoon: { place: "work", locationId: "loc-hesk-orchard", tileX: 28, tileY: 43, zoneRadiusTiles: 3 },
    dusk: { place: "home", locationId: "loc-lantern-bridge", tileX: 36, tileY: 17, zoneRadiusTiles: 2 },
    night: { place: "home", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
  },
  "isyra-vale": {
    dawn: { place: "home", locationId: "loc-cider-cellar", tileX: 64, tileY: 30, zoneRadiusTiles: 2 },
    morning: { place: "work", locationId: "loc-hesk-orchard", tileX: 56, tileY: 43, zoneRadiusTiles: 3 },
    afternoon: { place: "work", locationId: "loc-hesk-orchard", tileX: 56, tileY: 43, zoneRadiusTiles: 3 },
    dusk: { place: "home", locationId: "loc-cider-cellar", tileX: 64, tileY: 30, zoneRadiusTiles: 2 },
    night: { place: "home", locationId: "loc-cider-cellar", tileX: 64, tileY: 30, zoneRadiusTiles: 2 },
  },
  "prior-aldrin": {
    dawn: { place: "work", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
    morning: { place: "work", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
    afternoon: { place: "work", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
    dusk: { place: "home", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
    night: { place: "home", locationId: "loc-rivervale-priory", tileX: 18, tileY: 9, zoneRadiusTiles: 2 },
  },
  "seraphine-dumont": {
    dawn: { place: "work", locationId: "loc-lantern-bridge", tileX: 54, tileY: 16, zoneRadiusTiles: 2 },
    morning: { place: "work", locationId: "loc-lantern-bridge", tileX: 54, tileY: 16, zoneRadiusTiles: 2 },
    afternoon: { place: "work", locationId: "loc-lantern-bridge", tileX: 54, tileY: 16, zoneRadiusTiles: 2 },
    dusk: { place: "tavern", locationId: "loc-tarnished-flagon", tileX: 59, tileY: 29, zoneRadiusTiles: 2 },
    night: { place: "home", locationId: "loc-lantern-bridge", tileX: 54, tileY: 16, zoneRadiusTiles: 2 },
  },
}

const BARKS: Record<string, Partial<Record<TimeOfDay, string>>> = {
  "kael-thornmantle": {
    morning: "Keep your voice down. The river carries more than barges.",
    dusk: "Bridge lamps first. Then we talk.",
    night: "Flagon's loud tonight. Sit if you're staying.",
  },
  "gran-hesk": {
    morning: "If you're eating, you're paying. If you're listening, sit.",
    night: "Last cider's poured. Don't start trouble in my room.",
  },
  "tomas-briar": {
    morning: "The orchard keeps its own hours. Mind the roots.",
    night: "Moon's up. I'd rather be indoors.",
  },
}

export function resolveNpcSchedule(npcId: string, clock: WorldClock): NpcScheduleSlot {
  const canon = canonicalNpcId(npcId === "kael_rivervale" ? "kael-thornmantle" : npcId)
  const bands = RIVERVALE_SCHEDULES[canon]
  const slot = bands?.[clock.time] ?? bands?.afternoon
  if (!slot) {
    return {
      npcId: canon,
      place: "work",
      locationId: "rivervale",
      tileX: 48,
      tileY: 28,
      zoneRadiusTiles: 2,
    }
  }
  return { npcId: canon, ...slot }
}

export function scheduleHomePx(slot: NpcScheduleSlot): { x: number; y: number } {
  return tileCenterPx(slot.tileX, slot.tileY)
}

export function barkLineForNpc(npcId: string, clock: WorldClock, affinity = 0): string {
  const canon = canonicalNpcId(npcId === "kael_rivervale" ? "kael-thornmantle" : npcId)
  const line = BARKS[canon]?.[clock.time] ?? BARKS[canon]?.afternoon ?? "Safe travels."
  if (affinity >= 5 && canon === "kael-thornmantle") {
    return `${line} You again. Good.`
  }
  return line
}

export function hasAuthoredSchedule(npcId: string): boolean {
  const canon = canonicalNpcId(npcId === "kael_rivervale" ? "kael-thornmantle" : npcId)
  return Boolean(RIVERVALE_SCHEDULES[canon])
}
