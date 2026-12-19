import type { QuestDef } from "@/lib/game/quests/types"

export type QuestNotePayload =
  | { kind: "start"; title: string; text: string }
  | { kind: "update"; title: string; text: string }
  | { kind: "complete"; title: string; text: string }
  | { kind: "reward"; text: string }

export function noteStart(def: QuestDef): QuestNotePayload {
  return { kind: "start", title: def.title, text: `New quest: ${def.title}` }
}

export function noteUpdate(def: QuestDef): QuestNotePayload {
  return { kind: "update", title: def.title, text: `Quest updated: ${def.title}` }
}

export function noteComplete(def: QuestDef): QuestNotePayload {
  return { kind: "complete", title: def.title, text: `Quest complete: ${def.title}` }
}

export function noteReward(def: QuestDef): QuestNotePayload {
  return { kind: "reward", text: `Reward: ${def.rewards.text}` }
}