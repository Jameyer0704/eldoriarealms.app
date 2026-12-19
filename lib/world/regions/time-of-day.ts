import type { TimeOfDay } from "@/lib/game/world-clock"
import type { RegionId, RegionTimeOfDayEffect } from "@/lib/world/regions/types"

/** Region-wide atmosphere overlays — batch atmosphere + bible sensory cues. */
export const REGION_TIME_EFFECTS: readonly RegionTimeOfDayEffect[] = [
  {
    regionId: "harbor_estuary",
    time: "night",
    atmosphereClause: "Ferry lamps carve narrow gold paths across black water.",
  },
  {
    regionId: "harbor_estuary",
    time: "dawn",
    atmosphereClause: "Pear blossom and salt mist soften the registers before the clerks arrive.",
  },
  {
    regionId: "rivervale",
    time: "dusk",
    atmosphereClause: "Bridge bells sound farther apart as fog swallows the cider cellars.",
  },
  {
    regionId: "llerivalen",
    time: "night",
    atmosphereClause: "Masks do not come off until the marble stairs forget whose footstep echoed.",
  },
  {
    regionId: "silvergale",
    time: "night",
    atmosphereClause: "Silver leaves chime like quiet verdicts over the starlit pools.",
  },
  {
    regionId: "frosthold",
    time: "night",
    atmosphereClause: "Wolf-oath watch-fires pit the yard against a sky that feels sharpened.",
  },
  {
    regionId: "emberforge",
    time: "night",
    atmosphereClause: "Forges never fully cool; the mountain keeps its orange heartbeat.",
  },
  {
    regionId: "silkwood",
    time: "dusk",
    atmosphereClause: "Paths rearrange; the canopy expects a story before it opens.",
    extraTravelTurns: 1,
  },
  {
    regionId: "silkwood",
    time: "night",
    atmosphereClause: "Orchid perfume thickens until every branch sounds like a listener.",
    extraTravelTurns: 1,
  },
  {
    regionId: "ashbound_marches",
    time: "night",
    atmosphereClause: "War-drums answer each other across camps no map agrees on.",
  },
] as const

export function timeOfDayEffect(
  regionId: RegionId,
  time: TimeOfDay,
): RegionTimeOfDayEffect | undefined {
  return REGION_TIME_EFFECTS.find((e) => e.regionId === regionId && e.time === time)
}

export function regionAtmosphereForTime(
  baseMood: string,
  regionId: RegionId,
  time: TimeOfDay,
): string {
  const effect = timeOfDayEffect(regionId, time)
  if (!effect) return baseMood
  return `${baseMood} ${effect.atmosphereClause}`
}

export function extraTravelTurnsForDeparture(
  regionId: RegionId,
  time: TimeOfDay,
): 0 | 1 {
  return timeOfDayEffect(regionId, time)?.extraTravelTurns ?? 0
}