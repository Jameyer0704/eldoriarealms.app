import type { PortraitMood } from "@/lib/art/eldoria-plates"
import type { NpcEventKind, RomanceStage } from "@/lib/game/bonds/types"
import type { ScenePose, SceneTier } from "@/lib/scene/types"

export type PoseDerivationInput = {
  beat: "quiet" | "rising" | "crisis" | "fallout"
  tier: SceneTier
  combatActive?: boolean
  playerDamagedThisTurn?: boolean
  bondEventKind?: NpcEventKind | string | null
  stage?: RomanceStage
}

export function deriveScenePose(input: PoseDerivationInput): ScenePose {
  const ev = String(input.bondEventKind ?? "")
  if (ev.startsWith("gift_")) return "offering_gift"
  if (input.combatActive) {
    return input.playerDamagedThisTurn ? "injured" : "combat_ready"
  }
  if (input.beat === "crisis") {
    return input.playerDamagedThisTurn ? "injured" : "combat_ready"
  }
  if (input.beat === "fallout") return "resting"
  if (
    input.tier === "steamy" &&
    input.stage &&
    stageRank(input.stage) >= stageRank("confidant")
  ) {
    return "embrace"
  }
  if (input.beat === "rising") return "talking"
  return "standing"
}

function stageRank(stage: RomanceStage): number {
  const order: RomanceStage[] = [
    "stranger",
    "acquaintance",
    "friend",
    "spark",
    "confidant",
    "beloved",
  ]
  return order.indexOf(stage)
}

export function deriveCharacterMood(input: {
  stage?: RomanceStage
  lastBondEvent?: NpcEventKind | string | null
}): PortraitMood {
  const ev = String(input.lastBondEvent ?? "")
  if (["betrayed", "insulted", "boundary_crossed"].includes(ev)) return "hurt"
  if (ev === "lied") return "guarded"
  if (input.stage && stageRank(input.stage) <= stageRank("acquaintance")) return "guarded"
  if (input.stage && stageRank(input.stage) >= stageRank("spark")) return "warm"
  return "neutral"
}