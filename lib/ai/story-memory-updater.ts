import { generateText } from "ai"
import { z } from "zod"
import { resolveMemoryRoute, textProviderOptions } from "@/lib/ai/provider"
import { libraryRow } from "@/lib/game/library-retrieve"
import { lookupQuest } from "@/lib/content/quests"
import { loadXaiFailover, markXaiCreditsExhausted } from "@/lib/ai/xai-failover"
import { buildContentGuidelines } from "@/lib/ai/content-mode"
import {
  extractOpenerLine,
  parseStoryMemory,
  pushRecentOpener,
  type StoryMemory,
} from "@/lib/game/story-memory"
import { logger } from "@/lib/logger"
import { clampBond } from "@/lib/game/relationship-arcs"
import { memoryWithoutTurnSnapshot } from "@/lib/game/turn-snapshot"

export const memoryUpdateSchema = z.object({
  scene: z.object({
    where: z.string(),
    present: z.array(z.string()),
    timeOfDay: z.string(),
    tension: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    beat: z.enum(["quiet", "rising", "crisis", "fallout"]),
  }),
  facts: z.array(z.string()).max(16),
  npcs: z
    .array(
      z.object({
        id: z.string(),
        affection: z.number().min(-3).max(10),
        disposition: z.string(),
        lastSeen: z.string(),
        trust: z.number().min(0).max(10).optional(),
        tension: z.number().min(0).max(5).optional(),
        boundaries: z.string().max(80).optional(),
      }),
    )
    .max(12),
  threads: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        stakes: z.string(),
        status: z.enum(["open", "resolved"]),
      }),
    )
    .max(8),
  quests: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        kind: z.enum(["main", "side"]),
        objectives: z.array(z.object({ id: z.string(), text: z.string(), done: z.boolean() })),
        reward: z.string(),
        status: z.enum(["active", "complete"]),
      }),
    )
    .max(10)
    .optional(),
  promises: z
    .array(
      z.object({
        id: z.string(),
        who: z.string(),
        text: z.string(),
        status: z.enum(["open", "kept", "broken"]),
      }),
    )
    .max(6)
    .optional(),
  secrets: z.array(z.string()).max(6).optional(),
  companions: z
    .array(
      z.object({
        id: z.string(),
        affection: z.number().min(0).max(10),
        trust: z.number().min(0).max(10).optional(),
        tension: z.number().min(0).max(5).optional(),
        recruited: z.boolean().optional(),
      }),
    )
    .max(6)
    .optional(),
  grants: z
    .array(
      z.object({
        kind: z.enum(["item", "power"]),
        id: z.string(),
      }),
    )
    .max(2)
    .optional(),
  questMarks: z
    .array(
      z.object({
        questId: z.string(),
        objectiveId: z.string(),
        done: z.boolean(),
      }),
    )
    .max(3)
    .optional(),
})

type MemoryUpdate = z.infer<typeof memoryUpdateSchema>

function appendUniqueIds(list: string[] | undefined, id: string, cap: number): string[] {
  const base = list ?? []
  if (base.includes(id)) return base
  return [...base, id].slice(-cap)
}

export interface MergeMemoryOptions {
  /** NPC/companion ids whose meters were set by bond tags this turn — model deltas are skipped for them. */
  bondMeterNpcIds?: string[]
}

export function mergeMemory(
  base: StoryMemory,
  patch: MemoryUpdate,
  options?: MergeMemoryOptions,
): StoryMemory {
  const bondSkip = new Set(options?.bondMeterNpcIds?.map((id) => id.toLowerCase()) ?? [])
  const npcMap = new Map(base.npcs.map((n) => [n.id, n]))
  for (const delta of patch.npcs) {
    const prev = npcMap.get(delta.id)
    if (prev) {
      const skipMeters = bondSkip.has(delta.id.toLowerCase())
      npcMap.set(delta.id, {
        ...prev,
        affection: skipMeters
          ? prev.affection
          : clampBond(prev.affection, delta.affection, 2, 1, 10, -3),
        trust: skipMeters
          ? prev.trust
          : delta.trust !== undefined
            ? clampBond(prev.trust ?? 0, delta.trust, 2, 1, 10)
            : prev.trust,
        tension: skipMeters
          ? prev.tension
          : delta.tension !== undefined
            ? clampBond(prev.tension ?? 0, delta.tension, 2, 1, 5)
            : prev.tension,
        disposition: delta.disposition,
        lastSeen: delta.lastSeen,
        boundaries: delta.boundaries ?? prev.boundaries,
      })
    }
  }
  let companions = base.companions
  if (patch.companions && patch.companions.length > 0) {
    companions = base.companions.map((c) => {
      const delta = patch.companions!.find((d) => d.id === c.id)
      if (!delta) return c
      const skipMeters = bondSkip.has(c.id.toLowerCase())
      return {
        ...c,
        affection: skipMeters
          ? c.affection
          : clampBond(c.affection, delta.affection, 2, 1, 10),
        trust: skipMeters
          ? c.trust
          : delta.trust !== undefined
            ? clampBond(c.trust ?? 0, delta.trust, 2, 1, 10)
            : c.trust,
        tension: skipMeters
          ? c.tension
          : delta.tension !== undefined
            ? clampBond(c.tension ?? 0, delta.tension, 2, 1, 5)
            : c.tension,
        recruited: delta.recruited === true ? true : c.recruited,
      }
    })
  }
  const secrets =
    patch.secrets && patch.secrets.length > 0
      ? [...(base.secrets ?? []), ...patch.secrets].filter((s, i, arr) => arr.indexOf(s) === i).slice(-12)
      : base.secrets

  let heldItemIds = base.heldItemIds
  let knownPowerIds = base.knownPowerIds
  let activeQuestId = base.activeQuestId
  let doneObjectiveIds = base.doneObjectiveIds

  if (patch.grants?.length) {
    for (const grant of patch.grants) {
      if (!libraryRow(grant.kind, grant.id)) continue
      if (grant.kind === "item") {
        heldItemIds = appendUniqueIds(heldItemIds, grant.id, 24)
      } else {
        knownPowerIds = appendUniqueIds(knownPowerIds, grant.id, 12)
      }
    }
  }

  if (patch.questMarks?.length) {
    for (const mark of patch.questMarks) {
      if (!lookupQuest(mark.questId)) continue
      const quest = lookupQuest(mark.questId)!
      if (!quest.objectives.some((o) => o.id === mark.objectiveId)) continue
      if (mark.done) {
        doneObjectiveIds = appendUniqueIds(doneObjectiveIds, mark.objectiveId, 24)
        activeQuestId = mark.questId
      }
    }
  }

  return {
    ...base,
    scene: patch.scene,
    facts: [...base.facts, ...patch.facts].slice(-40),
    npcs: [...npcMap.values()],
    companions,
    threads: patch.threads.length > 0 ? patch.threads : base.threads,
    quests: patch.quests && patch.quests.length > 0 ? patch.quests : base.quests,
    promises: patch.promises && patch.promises.length > 0 ? patch.promises : base.promises,
    secrets,
    ...(heldItemIds?.length ? { heldItemIds } : {}),
    ...(knownPowerIds?.length ? { knownPowerIds } : {}),
    ...(activeQuestId ? { activeQuestId } : {}),
    ...(doneObjectiveIds?.length ? { doneObjectiveIds } : {}),
  }
}

export interface MemoryModelAttempt {
  provider: "xai" | "openrouter"
  modelName: string
  inputTokens: number
  outputTokens: number
  status: "ok" | "error"
}

export interface StoryMemoryUpdateResult {
  memory: StoryMemory
  attempts: MemoryModelAttempt[]
}

async function runMemoryModel(
  utility: ReturnType<typeof resolveMemoryRoute>,
  system: string,
  prompt: string,
): Promise<{ text: string; attempt: MemoryModelAttempt }> {
  try {
    const result = await generateText({
      model: utility.model,
      system,
      prompt,
      maxOutputTokens: 700,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(18000),
      providerOptions: utility.provider === "xai" ? textProviderOptions(utility.modelName) : undefined,
    })
    const usage = await result.usage
    return {
      text: result.text,
      attempt: {
        provider: utility.provider,
        modelName: utility.modelName,
        inputTokens: usage?.inputTokens ?? 0,
        outputTokens: usage?.outputTokens ?? 0,
        status: "ok",
      },
    }
  } catch (_err) {
    return {
      text: "",
      attempt: {
        provider: utility.provider,
        modelName: utility.modelName,
        inputTokens: 0,
        outputTokens: 0,
        status: "error",
      },
    }
  }
}

export async function updateStoryMemoryFromTurn(input: {
  memory: StoryMemory
  playerAction: string
  dmNarration: string
  mature: boolean
}): Promise<StoryMemoryUpdateResult> {
  const opener = extractOpenerLine(input.dmNarration)
  const memory = pushRecentOpener(input.memory, opener)
  const attempts: MemoryModelAttempt[] = []

  const system = `You maintain structured JSON story memory for a romantasy RPG. ${buildContentGuidelines(input.mature)}
Return ONLY valid JSON matching the schema fields. Merge NPC affection slowly (+0 to +2 per warm beat).`

  const memoryForPrompt = memoryWithoutTurnSnapshot(memory)
  const {
    courtRecord: _hiddenCourt,
    partyGate: _hiddenGate,
    lastTurn: _hiddenTurn,
    rewindSpent: _spent,
    bookmarks: _hiddenBookmarks,
    archivedAt: _hiddenArchive,
    pacingNote: _hiddenPacing,
    pinnedFacts: _hiddenPins,
    dmLength: _hiddenLength,
    playerNotes: _hiddenNotes,
    turnReactions: _hiddenReactions,
    ...promptMemory
  } = memoryForPrompt as StoryMemory & {
    lastTurn?: unknown
    rewindSpent?: unknown
    bookmarks?: unknown
    archivedAt?: unknown
    pacingNote?: unknown
    pinnedFacts?: unknown
    dmLength?: unknown
    playerNotes?: unknown
    turnReactions?: unknown
  }

  const prompt = `CURRENT MEMORY:
${JSON.stringify(promptMemory)}

PLAYER ACTION:
${input.playerAction.slice(0, 800)}

DM NARRATION:
${input.dmNarration.slice(0, 2000)}

Update scene, facts, npc affection/disposition, and quest threads. Optional library grants: grants (item|power ids from catalog), questMarks (objective done). JSON only:
{"scene":{...},"facts":["new fact"],"npcs":[{"id":"...","affection":0,"disposition":"...","lastSeen":"..."}],"threads":[...]}`

  try {
    await loadXaiFailover()
    let utility = resolveMemoryRoute(!!input.memory.tideglass)
    let run = await runMemoryModel(utility, system, prompt)
    attempts.push(run.attempt)

    if (run.attempt.status === "error" && utility.provider === "xai") {
      await markXaiCreditsExhausted()
      utility = resolveMemoryRoute()
      run = await runMemoryModel(utility, system, prompt)
      attempts.push(run.attempt)
    }

    if (run.attempt.status === "error" || !run.text) {
      return { memory, attempts }
    }

    const jsonMatch = run.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return { memory, attempts }
    const parsed = memoryUpdateSchema.safeParse(JSON.parse(jsonMatch[0]))
    if (!parsed.success) return { memory, attempts }
    return { memory: mergeMemory(memory, parsed.data), attempts }
  } catch (err) {
    logger.warn("story_memory_update_failed", { err: String(err) })
    return { memory, attempts }
  }
}

export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory {
  return parseStoryMemory(raw) ?? fallback
}
