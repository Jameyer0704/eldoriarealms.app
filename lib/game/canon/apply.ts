import { mergeOrAppendFact } from "@/lib/game/canon/facts"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import type { CanonValidationResult, StoryMemoryWithCanon } from "@/lib/game/canon/types"

export function applyCanonTags(
  memory: StoryMemoryWithCanon,
  validation: CanonValidationResult,
): StoryMemoryWithCanon & import("@/lib/game/canon/types").CanonFields {
  const next = hydrateCanonFields(memory)
  const turn = next.world.clock.turnCount
  const heroine: typeof next.heroine = { ...next.heroine, wounds: [...next.heroine.wounds], vows: [...next.heroine.vows] }
  const world: typeof next.world = {
    ...next.world,
    worldFlags: { ...next.world.worldFlags },
    bosses: { ...next.world.bosses },
  }
  let canonFacts = [...next.canonFacts]

  for (const fact of validation.accepted.facts) {
    canonFacts = mergeOrAppendFact(canonFacts, {
      scope: fact.scope,
      subjectId: fact.subjectId,
      text: fact.text,
      weight: fact.weight,
      turn,
    }, turn)
  }

  for (const flag of validation.accepted.flags) {
    world.worldFlags[flag.key] = flag.value
  }

  for (const wound of validation.accepted.wounds) {
    if (wound.action === "add") {
      heroine.wounds = [
        ...heroine.wounds.filter((w) => w.id !== wound.id),
        {
          id: wound.id,
          label: wound.label,
          severity: wound.severity ?? "scratch",
          source: "scene",
          turnInflicted: turn,
          healed: false,
        },
      ].slice(-16)
    } else {
      heroine.wounds = heroine.wounds.map((w) =>
        w.id === wound.id ? { ...w, healed: true } : w,
      )
    }
  }

  for (const vow of validation.accepted.vows) {
    const existing = heroine.vows.find((v) => v.withNpcId === vow.npcId && v.status === "open")
    if (vow.status === "open") {
      heroine.vows = [
        ...heroine.vows,
        {
          id: `vow_${vow.npcId}_${turn}`,
          withNpcId: vow.npcId,
          text: vow.text,
          status: "open" as const,
          turn,
        },
      ].slice(-12)
    } else if (existing) {
      const nextStatus = vow.status
      heroine.vows = heroine.vows.map((v) =>
        v.id === existing.id ? { ...v, status: nextStatus } : v,
      )
    }
  }

  for (const bossTag of validation.accepted.boss) {
    const row = world.bosses[bossTag.bossId]
    if (!row) continue
    const updated = { ...row }
    if (bossTag.action === "damage" && typeof bossTag.amount === "number") {
      updated.hpCurrent = Math.max(0, updated.hpCurrent - bossTag.amount)
      if (updated.hpCurrent === 0) {
        updated.status = "defeated"
        updated.defeatedTurn = turn
      } else if (updated.hpMax > 0 && updated.hpCurrent / updated.hpMax <= 0.33) {
        updated.phase = 3
        updated.status = "phase_3"
      } else if (updated.hpMax > 0 && updated.hpCurrent / updated.hpMax <= 0.66) {
        updated.phase = 2
        updated.status = "phase_2"
      }
    } else if (bossTag.action === "spare") {
      updated.status = "spared"
    } else if (bossTag.action === "escape") {
      updated.status = "escaped"
    } else if (bossTag.action === "phase_trigger") {
      const nextPhase = Math.min(3, updated.phase + 1) as 1 | 2 | 3
      updated.phase = nextPhase
      updated.status = nextPhase === 2 ? "phase_2" : nextPhase === 3 ? "phase_3" : updated.status
    }
    world.bosses[bossTag.bossId] = updated
  }

  return {
    ...next,
    canonVersion: 2,
    heroine,
    world,
    canonFacts,
  }
}