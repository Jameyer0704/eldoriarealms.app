import { enemyTemplate } from "@/lib/game/explore/combat-encounters"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { CombatStartInput } from "@/lib/game/explore/combat-types"
import { defaultPlayerCellForScene } from "@/lib/game/explore/combat-start"

/** A few encounters have a spawn but no separate interactable marker. */
export function encounterHotspots(scene: ExploreScene): ExploreHotspot[] {
  if (!scene.combat?.enabled) return []
  const targets: ExploreHotspot[] = []
  for (const { enemyId, at } of scene.combat.enemySpawns ?? []) {
    const enemy = enemyTemplate(enemyId)
    if (!enemy || scene.hotspots.some(h => h.type === "enemy" && h.refId === enemyId)) continue
    targets.push({
      id: "enemy-" + enemyId, type: "enemy", label: enemy.name, refId: enemyId,
      shape: { kind: "circle", ...at, r: .035 }, standAt: at, defaultAction: "attack", actions: ["attack"],
    })
  }
  return targets
}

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