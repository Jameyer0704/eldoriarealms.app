import { readQuestProgress, readRumours } from "@/lib/game/quests/progress"
import { QUEST_LIBRARY_INDEX } from "@/lib/game/quests/library-catalog"
import type { QuestLibraryIndexEntry } from "@/lib/game/quests/library-catalog"
import { buildPrerequisiteContext, questLibraryPrerequisitesMet } from "@/lib/game/quests/prerequisites"
import type { QuestProgress } from "@/lib/game/quests/types"

export interface RumourQuestLink {
  /** Rumour catalog id or the `setsFlag` string from a heard rumour. */
  rumourKey: string
  questId: string
}

/** Maps rumours to quests that become discoverable once the rumour is heard. */
export const RUMOUR_QUEST_LINKS: RumourQuestLink[] = [
  { rumourKey: "rumour_rv_ink_bridge", questId: "q_rv_bridge_ledger" },
  { rumourKey: "rv_ink_bridge", questId: "q_rv_bridge_ledger" },
  { rumourKey: "rumour_daily_whispers", questId: "q_daily_letters" },
  { rumourKey: "rumour_quiet_hearth", questId: "q_daily_hearth" },
]

function indexEntryForQuest(questId: string): QuestLibraryIndexEntry | undefined {
  return QUEST_LIBRARY_INDEX.find((e) => e.id === questId)
}

function heardKeys(memory: unknown): Set<string> {
  const keys = new Set<string>()
  for (const r of readRumours(memory)) {
    keys.add(r.id)
    keys.add(r.source)
  }
  const flags = (memory as { questFlags?: unknown })?.questFlags
  if (Array.isArray(flags)) {
    for (const f of flags) {
      if (typeof f === "string") keys.add(f)
    }
  }
  return keys
}

/** Quest ids the player may accept after hearing matching rumours (prereqs still apply). */
export function discoverQuestIdsFromRumours(memory: unknown): string[] {
  const heard = heardKeys(memory)
  const ctx = buildPrerequisiteContext(memory)
  const out = new Set<string>()
  for (const link of RUMOUR_QUEST_LINKS) {
    if (!heard.has(link.rumourKey)) continue
    const entry = indexEntryForQuest(link.questId)
    if (!entry) continue
    const pseudoDef = {
      id: entry.id,
      title: entry.title,
      kind: entry.kind,
      summary: "",
      startWhen: "campaign_start" as const,
      steps: [],
      startStepId: "",
      rewards: { text: "" },
      regionId: entry.regionId,
      chapterMin: entry.chapterMin,
      prerequisites: entry.prerequisites,
    }
    if (questLibraryPrerequisitesMet(pseudoDef, ctx)) {
      out.add(link.questId)
    }
  }
  return [...out]
}

/** Mark discovered quests as `available` without auto-starting them. */
export function applyRumourQuestDiscovery(
  memory: unknown,
  turn: number,
  progressIn?: QuestProgress[],
): QuestProgress[] {
  const progress = progressIn ?? readQuestProgress(memory)
  const discovered = discoverQuestIdsFromRumours(memory)
  let next = progress
  for (const questId of discovered) {
    const existing = next.find((p) => p.questId === questId)
    if (existing && existing.status !== "available") continue
    if (existing) continue
    next = [
      ...next,
      {
        questId,
        status: "available",
        currentStepIds: [],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: turn,
      },
    ]
  }
  return next
}