import { LEARN_TOOLTIP_IDS, type LearnTooltipId } from "@/lib/game/content/rules-glossary"
import type { LearnProgress, LearnSignal } from "./types"

export function tooltipTriggeredBy(signal: LearnSignal): LearnTooltipId | null {
  switch (signal.type) {
    case "dice":
      return "d20"
    case "fight":
      return "ac"
    default:
      return null
  }
}

export function tooltipsTriggeredByContext(input: {
  sawD20?: boolean
  sawAbilityCheck?: boolean
  sawAc?: boolean
  sawHp?: boolean
  sawAdvantage?: boolean
  sawSavingThrow?: boolean
}): LearnTooltipId[] {
  const ids: LearnTooltipId[] = []
  if (input.sawD20) ids.push("d20")
  if (input.sawAbilityCheck) ids.push("ability_check")
  if (input.sawAc) ids.push("ac")
  if (input.sawHp) ids.push("hp")
  if (input.sawAdvantage) ids.push("advantage")
  if (input.sawSavingThrow) ids.push("saving_throw")
  return ids
}

export function nextUnseenTooltip(
  progress: LearnProgress,
  candidates: LearnTooltipId[],
): LearnTooltipId | null {
  for (const id of candidates) {
    if (!LEARN_TOOLTIP_IDS.includes(id)) continue
    if (progress.dismissedTooltips.includes(id)) continue
    if (progress.seenTooltips.includes(id) && progress.guidance === "tactical") continue
    return id
  }
  return null
}

export function markTooltipSeen(progress: LearnProgress, id: LearnTooltipId): LearnProgress {
  if (progress.seenTooltips.includes(id)) return progress
  return { ...progress, seenTooltips: [...progress.seenTooltips, id] }
}

export function dismissTooltip(progress: LearnProgress, id: LearnTooltipId): LearnProgress {
  const seen = progress.seenTooltips.includes(id)
    ? progress.seenTooltips
    : [...progress.seenTooltips, id]
  const dismissed = progress.dismissedTooltips.includes(id)
    ? progress.dismissedTooltips
    : [...progress.dismissedTooltips, id]
  return { ...progress, seenTooltips: seen, dismissedTooltips: dismissed }
}

export function shouldShowFirstTimeTooltip(
  progress: LearnProgress,
  id: LearnTooltipId,
): boolean {
  return !progress.dismissedTooltips.includes(id)
}
