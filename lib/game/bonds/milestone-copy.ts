import type { RomanceStage } from "./types"

export interface MilestoneCopy {
  label: string
  leanIn: string
  notYet: string
  friendship: string
  narrationDecline: string
}

export function milestonePromptLabel(npcName: string): string {
  return `A moment with ${npcName}`
}

export const MILESTONE_BUTTONS = {
  leanIn: "Lean in",
  notYet: "Not yet",
  friendship: "Keep this a friendship",
} as const

/** PG-13 milestone beat copy for public UI and default narrator prompts. */
export function milestoneCopyForStage(stage: RomanceStage, npcName: string): MilestoneCopy {
  const label = milestonePromptLabel(npcName)
  switch (stage) {
    case "acquaintance":
      return {
        label,
        leanIn: "Let them see you clearly.",
        notYet: "Leave it for another crossing.",
        friendship: "Keep this a friendship",
        narrationDecline: `${npcName} nods, unhurried. The moment passes without heat.`,
      }
    case "spark":
      return {
        label,
        leanIn: "Lean in",
        notYet: "Not yet",
        friendship: "Keep this a friendship",
        narrationDecline: `You step back. ${npcName} lets the almost-moment go.`,
      }
    case "confidant":
      return {
        label,
        leanIn: "Share the truth between you.",
        notYet: "Hold the secret a little longer.",
        friendship: "Keep this a friendship",
        narrationDecline: `${npcName} accepts the distance. The secret stays unspoken for now.`,
      }
    case "beloved":
      return {
        label,
        leanIn: "Answer the vow in your own words.",
        notYet: "Ask for time.",
        friendship: "Keep this a friendship",
        narrationDecline: `You choose friendship. ${npcName} smiles like it costs them nothing.`,
      }
    default:
      return {
        label,
        leanIn: MILESTONE_BUTTONS.leanIn,
        notYet: MILESTONE_BUTTONS.notYet,
        friendship: MILESTONE_BUTTONS.friendship,
        narrationDecline: `${npcName} waits without pressing.`,
      }
  }
}

export function matureMilestoneAllowed(stage: RomanceStage): boolean {
  return stage === "confidant" || stage === "beloved"
}