import type { QuestRegistryStubs } from "@/lib/game/content/quests/registries"
import { journalPinView } from "@/lib/game/quests/journal-pin"
import { questPromptContext } from "@/lib/game/quests/prompt-context"
import type { QuestDef, StepCondition } from "@/lib/game/quests/types"

export const DM_QUEST_PROPOSAL_INSTRUCTION =
  'When a local offers a small errand already supported by a known place and person, you may append one tag: [QUEST_PROPOSE: {"id":"...","title":"...","summary":"...","regionId":"...","locationId":"...","npcId":"...","objective":"talk"}]. Use only ids from the registries. Do not invent places, people, or items.'

export type DmQuestObjective = "visit" | "talk" | "collect" | "defeat" | "choose"

export interface DmQuestProposalInput {
  id: string
  title: string
  summary: string
  regionId: string
  locationId: string
  npcId?: string
  itemId?: string
  defeatTargetId?: string
  objective: DmQuestObjective
}

export type DmQuestProposalResult =
  | { ok: true; quest: QuestDef }
  | { ok: false; errors: string[] }

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined
  return value as Record<string, unknown>
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key]
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

export function questNarratorContext(memory: unknown): string {
  const pin = journalPinView(memory)
  const active = questPromptContext(memory, 700)
  if (pin.empty || !pin.title) return active ? `Tracked quests: ${active}` : ""
  const next = pin.nextObjective ?? pin.summary ?? ""
  return [`Pinned quest: ${pin.title}.`, next, active && active !== pin.title ? `Also tracked: ${active}` : ""]
    .filter(Boolean)
    .join(" ")
}

export function validateDmQuestProposal(
  raw: unknown,
  registries: QuestRegistryStubs,
): DmQuestProposalResult {
  const record = asRecord(raw)
  const errors: string[] = []
  if (!record) return { ok: false, errors: ["Proposal must be an object"] }
  const id = readString(record, "id")
  const title = readString(record, "title")
  const summary = readString(record, "summary")
  const regionId = readString(record, "regionId")
  const locationId = readString(record, "locationId")
  const npcId = readString(record, "npcId")
  const itemId = readString(record, "itemId")
  const defeatTargetId = readString(record, "defeatTargetId")
  const objective = readString(record, "objective") as DmQuestObjective | undefined
  if (!id) errors.push("id")
  if (!title) errors.push("title")
  if (!summary) errors.push("summary")
  if (!regionId || !registries.regionIds.has(regionId)) errors.push("regionId")
  if (!locationId || !registries.locationIds.has(locationId)) errors.push("locationId")
  if (locationId && regionId && registries.locationRegion.get(locationId) !== regionId) {
    errors.push("location_region_mismatch")
  }
  const allowed: DmQuestObjective[] = ["visit", "talk", "collect", "defeat", "choose"]
  if (!objective || !allowed.includes(objective)) errors.push("objective")
  if ((objective === "talk" || objective === "choose") && (!npcId || !registries.npcIds.has(npcId))) {
    errors.push("npcId")
  }
  if (objective === "collect" && (!itemId || !registries.itemIds.has(itemId))) errors.push("itemId")
  if (objective === "defeat" && (!defeatTargetId || !registries.defeatTargetIds.has(defeatTargetId))) {
    errors.push("defeatTargetId")
  }
  if (npcId && !registries.npcIds.has(npcId)) errors.push("npcId")
  if (itemId && !registries.itemIds.has(itemId)) errors.push("itemId")
  if (errors.length || !id || !title || !summary || !regionId || !locationId || !objective) {
    return { ok: false, errors }
  }

  let completeWhen: StepCondition
  if (objective === "talk" || objective === "choose") completeWhen = { type: "talk", npcId: npcId! }
  else if (objective === "collect") completeWhen = { type: "have_item", itemId: itemId! }
  else if (objective === "defeat") completeWhen = { type: "defeat", targetId: defeatTargetId! }
  else completeWhen = { type: "visit", locationId }

  const quest: QuestDef = {
    id,
    title,
    kind: "world",
    regionId,
    summary,
    startWhen: { type: "visit", locationId },
    startStepId: "offer",
    rewards: {
      xp: 35,
      gold: 10,
      text: summary,
      ...(itemId ? { items: [itemId] } : {}),
      ...(npcId ? { bond: [{ npcId, kind: "errand_kept" }] } : {}),
    },
    steps: [
      {
        id: "offer",
        title,
        journalText: summary,
        locationId,
        ...(npcId ? { npcIds: [npcId] } : {}),
        completeWhen,
        next: [],
      },
    ],
  }
  return { ok: true, quest }
}

export function parseDmQuestProposalTags(text: string): unknown[] {
  const tags: unknown[] = []
  const pattern = /\[QUEST_PROPOSE:\s*(\{[\s\S]*?\})\]/g
  for (const match of text.matchAll(pattern)) {
    try {
      tags.push(JSON.parse(match[1] ?? ""))
    } catch {
      continue
    }
  }
  return tags
}
