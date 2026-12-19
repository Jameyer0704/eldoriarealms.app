import { stageIndex } from "@/lib/game/bonds/stage-gates"
import type { RomanceStage } from "@/lib/game/bonds/types"
import type { SpellDef } from "./spells"
import { DUET_SPELL_UNLOCK_STAGE } from "./spells"
import type { MagicStat } from "./schools"

/** Max stacked item bonus on any single d20 check (items-catalog §1). */
export const MAX_STACKED_DICE_MODIFIER = 4

export type CastOutcomeKind = "critical_cast" | "success" | "fail_forward" | "wild_surge"

export interface CastingModifierParts {
  spellcastingMod: number
  proficiencyBonus: number
  itemBonuses: number[]
  duetResonanceBonus?: number
  duetItemBonus?: number
}

export interface ResolvedCastingModifier {
  total: number
  itemBonusApplied: number
  parts: CastingModifierParts
}

export interface CastRollResolution {
  naturalRoll: number
  total: number
  dc: number
  meetsDc: boolean
  outcome: CastOutcomeKind
  /** Slot refunded on critical cast. */
  refundSlot: boolean
  /** Always consumes slot/charge on resolution except crit refund replaces net spend. */
  consumesResource: boolean
  failForwardNote: string | null
  complicationNote: string | null
}

export interface DuetCastContext {
  bondStage: RomanceStage
  npcPresentInScene: boolean
  resonanceUsedThisEncounter?: boolean
  duetMagicItemBonus?: number
}

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

/** Sum item `scope: spell` bonuses and cap at +4. */
export function capStackedItemBonus(bonuses: number[]): number {
  const sum = bonuses.reduce((a, b) => a + b, 0)
  return Math.min(MAX_STACKED_DICE_MODIFIER, Math.max(0, sum))
}

export function resolveCastingModifier(parts: CastingModifierParts): ResolvedCastingModifier {
  const itemBonusApplied = capStackedItemBonus(parts.itemBonuses)
  const duetRes = parts.duetResonanceBonus ?? 0
  const duetItem = parts.duetItemBonus ?? 0
  const total =
    parts.spellcastingMod +
    parts.proficiencyBonus +
    itemBonusApplied +
    duetRes +
    duetItem
  return {
    total,
    itemBonusApplied,
    parts: { ...parts, duetResonanceBonus: duetRes, duetItemBonus: duetItem },
  }
}

export function statModifierFromScores(
  stat: MagicStat,
  scores: Partial<Record<MagicStat | "str" | "dex" | "con", number>>,
): number {
  const key = stat === "str" ? "str" : stat
  const score = scores[key] ?? 10
  return abilityModifier(score)
}

/** Canonical DM roll line (narrator-prompt / roll-request). */
export function formatSpellRollLine(
  spellName: string,
  modifier: number,
  dc: number,
): string {
  const modStr = modifier >= 0 ? `+${modifier}` : `${modifier}`
  return `🎲 ROLL: d20${modStr} for ${spellName} (DC ${dc})`
}

export function bondResonanceCastBonus(
  stage: RomanceStage,
  loveInterestPresent: boolean,
  alreadyUsedThisEncounter: boolean,
): number {
  if (!loveInterestPresent || alreadyUsedThisEncounter) return 0
  if (stageIndex(stage) >= stageIndex("friend")) return 1
  return 0
}

export function duetSpellUnlocked(stage: RomanceStage): boolean {
  return stageIndex(stage) >= stageIndex(DUET_SPELL_UNLOCK_STAGE)
}

export function canCastDuetSpell(
  spell: SpellDef,
  ctx: DuetCastContext,
): { ok: boolean; reason?: string } {
  if (!spell.duet) return { ok: true }
  const min = spell.cost.minStage ?? DUET_SPELL_UNLOCK_STAGE
  if (stageIndex(ctx.bondStage) < stageIndex(min)) {
    return { ok: false, reason: "below_spark" }
  }
  if (!ctx.npcPresentInScene) {
    return { ok: false, reason: "npc_not_present" }
  }
  return { ok: true }
}

export function resolveSpellCast(
  naturalRoll: number,
  modifier: number,
  dc: number,
): CastRollResolution {
  const total = naturalRoll + modifier
  const meetsDc = total >= dc

  if (naturalRoll === 1) {
    return {
      naturalRoll,
      total,
      dc,
      meetsDc: false,
      outcome: "wild_surge",
      refundSlot: false,
      consumesResource: true,
      failForwardNote:
        "The spell misfires with a memorable complication—the slot is still spent.",
      complicationNote:
        "Wild Surge: sparks betray you, a lantern shatters, or a glowing mark lingers on your skin.",
    }
  }

  if (naturalRoll === 20) {
    return {
      naturalRoll,
      total,
      dc,
      meetsDc: true,
      outcome: "critical_cast",
      refundSlot: true,
      consumesResource: false,
      failForwardNote: null,
      complicationNote: null,
    }
  }

  if (meetsDc) {
    return {
      naturalRoll,
      total,
      dc,
      meetsDc: true,
      outcome: "success",
      refundSlot: false,
      consumesResource: true,
      failForwardNote: null,
      complicationNote: null,
    }
  }

  return {
    naturalRoll,
    total,
    dc,
    meetsDc: false,
    outcome: "fail_forward",
    refundSlot: false,
    consumesResource: true,
    failForwardNote:
      "Failure still lands a partial effect or magical backlash—never stalls the scene.",
    complicationNote: "Mist parts too soon, sparks betray your hiding spot, or tension rises (+1).",
  }
}

export interface BuildCastRollInput {
  spell: SpellDef
  statScore: number
  proficiencyBonus: number
  itemSpellBonuses?: number[]
  duetCtx?: DuetCastContext
  loveInterestPresent?: boolean
  resonanceUsedThisEncounter?: boolean
}

export function buildSpellCastRoll(input: BuildCastRollInput): {
  line: string
  modifier: ResolvedCastingModifier
  dc: number
} {
  const spellMod = abilityModifier(input.statScore)
  let duetRes = 0
  const duetItem = input.duetCtx?.duetMagicItemBonus ?? 0

  if (input.duetCtx && input.loveInterestPresent) {
    duetRes = bondResonanceCastBonus(
      input.duetCtx.bondStage,
      input.duetCtx.npcPresentInScene,
      input.resonanceUsedThisEncounter ?? input.duetCtx.resonanceUsedThisEncounter ?? false,
    )
  }

  const modifier = resolveCastingModifier({
    spellcastingMod: spellMod,
    proficiencyBonus: input.proficiencyBonus,
    itemBonuses: input.itemSpellBonuses ?? [],
    duetResonanceBonus: duetRes,
    duetItemBonus: duetItem,
  })

  return {
    line: formatSpellRollLine(input.spell.name, modifier.total, input.spell.dc),
    modifier,
    dc: input.spell.dc,
  }
}

/** Grimoire copy tokens (spec §6). */
export const GRIMOIRE_COPY = {
  panelTitle: "Grimoire",
  tabSpells: "Spells",
  tabDuet: "Duet Magic",
  tabSchools: "Schools",
  slotMeter: "Spell slots",
  threadMeter: "Thread points",
  cast: "Cast",
  overcharge: "Overcharge (takes 1d6 strain)",
  empty: "No spells learned yet. Magic answers when the realm tests you.",
  duetLock: (name: string) => `Reach Spark with ${name} to unlock this duet.`,
  duetReady: (name: string) => `Ready with ${name}`,
} as const