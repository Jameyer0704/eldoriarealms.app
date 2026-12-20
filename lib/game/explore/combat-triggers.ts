import type { ExploreHotspot } from "@/lib/game/explore/schema"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { CombatStartInput } from "@/lib/game/explore/combat-types"
import { defaultPlayerCellForScene } from "@/lib/game/explore/combat-start"

export function combatStartFromHotspot(input: {
  sessionId: string
  scene: ExploreScene
  hotspot: ExploreHotspot
  clientTurn: number
  seed: string
  playerCell?: { row: number; col: number }
}): CombatStartInput | null {
  if (input.hotspot.type !== "enemy") return null
  const enemyId = input.hotspot.refId ?? input.hotspot.id
  return {
    sessionId: input.sessionId,
    locationId: input.scene.locationId,
    source: "hotspot",
    enemyIds: [enemyId],
    bossId: input.scene.combat?.bossId,
    playerCell: input.playerCell ?? defaultPlayerCellForScene(input.scene),
    seed: input.seed,
    clientTurn: input.clientTurn,
  }
}

export function combatStartFromAmbush(input: {
  sessionId: string
  scene: ExploreScene
  enemyIds: string[]
  clientTurn: number
  seed: string
}): CombatStartInput {
  return {
    sessionId: input.sessionId,
    locationId: input.scene.locationId,
    source: "ambush",
    enemyIds: input.enemyIds.length ? input.enemyIds : (input.scene.combat?.enemySpawns?.map((s) => s.enemyId) ?? []),
    bossId: input.scene.combat?.bossId,
    playerCell: defaultPlayerCellForScene(input.scene),
    seed: input.seed,
    clientTurn: input.clientTurn,
  }
}