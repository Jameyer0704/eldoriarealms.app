import type { AnimState } from "@/lib/world3d/types"
import type { CombatEncounter, CombatFeedback } from "@/lib/game/combat/types"

export function idleAnims(encounter: CombatEncounter): Record<string, AnimState> {
  const anims: Record<string, AnimState> = {}
  for (const fighter of encounter.fighters) {
    if (fighter.hp <= 0 || (encounter.status === "defeat" && fighter.team === "player")) {
      anims[fighter.id] = "death"
    } else if (encounter.status === "victory" && fighter.team === "player" && fighter.hp > 0) {
      anims[fighter.id] = "victory"
    } else {
      anims[fighter.id] = "idle"
    }
  }
  return anims
}

export function animForFeedback(
  feedback: CombatFeedback | null | undefined,
  actorId: string,
  targetId: string | undefined,
  action: "attack" | "cast" | "block" | "heal" | "move",
): Record<string, AnimState> {
  const anims: Record<string, AnimState> = {}
  if (action === "block") anims[actorId] = "block"
  else if (action === "cast" || action === "heal") anims[actorId] = "cast"
  else if (action === "move") anims[actorId] = "walk"
  else anims[actorId] = "attack"

  if (!feedback || !targetId) return anims
  if (feedback.kind === "miss") return anims
  if (feedback.kind === "heal") {
    anims[targetId] = "idle"
    return anims
  }
  if (feedback.kind === "damage") anims[targetId] = "hit"
  return anims
}

export function withDeaths(
  anims: Record<string, AnimState>,
  encounter: CombatEncounter,
): Record<string, AnimState> {
  const next = { ...anims }
  for (const fighter of encounter.fighters) {
    if (fighter.hp <= 0) next[fighter.id] = "death"
  }
  if (encounter.status === "victory") {
    const hero = encounter.fighters.find((fighter) => fighter.team === "player")
    if (hero && hero.hp > 0) next[hero.id] = "victory"
  }
  return next
}
