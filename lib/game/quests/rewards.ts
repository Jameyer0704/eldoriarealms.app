import type { QuestDef, QuestKind, QuestRewards } from "@/lib/game/quests/types"

interface RewardBand {
  xpMin: number
  xpMax: number
  goldMin: number
  goldMax: number
}

const REWARD_BANDS: Record<QuestKind, RewardBand> = {
  main: { xpMin: 150, xpMax: 600, goldMin: 30, goldMax: 250 },
  romance: { xpMin: 120, xpMax: 300, goldMin: 0, goldMax: 50 },
  faction: { xpMin: 100, xpMax: 350, goldMin: 40, goldMax: 180 },
  world: { xpMin: 80, xpMax: 220, goldMin: 25, goldMax: 120 },
  repeatable: { xpMin: 40, xpMax: 75, goldMin: 15, goldMax: 40 },
}

function lerp(min: number, max: number, t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return Math.round(min + (max - min) * clamped)
}

/** Scale reward bands by chapter (1–10) and step count within the band. */
function bandTForQuest(def: QuestDef): number {
  const steps = def.steps.length
  const chapter = def.chapterMin ?? 1
  const chapterT = (chapter - 1) / 9
  const stepT = Math.min(1, Math.max(0, (steps - 1) / 5))
  return chapterT * 0.6 + stepT * 0.4
}

export function defaultRewardsForKind(
  kind: QuestKind,
  def: QuestDef,
): Pick<QuestRewards, "xp" | "gold"> {
  const band = REWARD_BANDS[kind]
  const t = bandTForQuest(def)
  return {
    xp: lerp(band.xpMin, band.xpMax, t),
    gold: kind === "romance" && t < 0.5 ? 0 : lerp(band.goldMin, band.goldMax, t),
  }
}

/** Merge authored rewards with economy bands when xp/gold omitted. */
export function calculateQuestRewards(def: QuestDef): QuestRewards {
  const defaults = defaultRewardsForKind(def.kind, def)
  const base = def.rewards
  return {
    ...base,
    xp: base.xp ?? defaults.xp,
    gold: base.gold ?? defaults.gold,
  }
}

export function rewardSummaryText(def: QuestDef): string {
  const r = calculateQuestRewards(def)
  const parts: string[] = []
  if (r.xp) parts.push(`${r.xp} XP`)
  if (r.gold) parts.push(`${r.gold} gp`)
  if (r.items?.length) parts.push(r.items.join(", "))
  if (r.text) parts.push(r.text)
  return parts.join(" · ")
}