/**
 * Static location plate URLs until Stream E1 ships `lib/art/eldoria-plates.ts`.
 * Delete this module after E1 merges and import `@/lib/art/eldoria-plates` instead.
 */

import type { TimeOfDay } from "@/lib/game/world-clock"

export function locationPlateUrl(artKey: string, time: TimeOfDay): string {
  const bucket =
    time === "dusk" && artKey === "harbor_docks"
      ? "dusk"
      : time === "dawn" || time === "morning" || time === "afternoon"
        ? "day"
        : "night"
  return `/images/eldoria/locations/${artKey}-${bucket}.webp`
}

export function npcPortraitUrl(npcId: string): string {
  return `/images/eldoria/portraits/${npcId}.webp`
}