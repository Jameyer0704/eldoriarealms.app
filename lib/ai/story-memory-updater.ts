import { generateText } from "ai"
import { z } from "zod"
import { resolveUtilityRoute, textProviderOptions } from "@/lib/ai/provider"
import { isXaiCreditFailure, loadXaiFailover, markXaiCreditsExhausted } from "@/lib/ai/xai-failover"
import { buildContentGuidelines } from "@/lib/ai/content-mode"
import {
  extractOpenerLine,
  parseStoryMemory,
  pushRecentOpener,
  type StoryMemory,
} from "@/lib/game/story-memory"
import { logger } from "@/lib/logger"

const memoryUpdateSchema = z.object({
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
})

function mergeMemory(base: StoryMemory, patch: z.infer<typeof memoryUpdateSchema>): StoryMemory {
  const npcMap = new Map(base.npcs.map((n) => [n.id, n]))
  for (const delta of patch.npcs) {
    const prev = npcMap.get(delta.id)
    if (prev) {
      npcMap.set(delta.id, { ...prev, ...delta })
    }
  }
  const secrets =
    patch.secrets && patch.secrets.length > 0
      ? [...(base.secrets ?? []), ...patch.secrets].filter((s, i, arr) => arr.indexOf(s) === i).slice(-12)
      : base.secrets
  return {
    ...base,
    scene: patch.scene,
    facts: [...base.facts, ...patch.facts].slice(-40),
    npcs: [...npcMap.values()],
    threads: patch.threads.length > 0 ? patch.threads : base.threads,
    quests: patch.quests && patch.quests.length > 0 ? patch.quests : base.quests,
    promises: patch.promises && patch.promises.length > 0 ? patch.promises : base.promises,
    secrets,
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
  utility: ReturnType<typeof resolveUtilityRoute>,
  system: string,
  prompt: string,
): Promise<{ text: string; attempt: MemoryModelAttempt }> {
  try {
    const result = await generateText({
      model: utility.model,
      system,
      prompt,
      maxOutputTokens: 700,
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
  } catch (err) {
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

  const prompt = `CURRENT MEMORY:
${JSON.stringify(memory)}

PLAYER ACTION:
${input.playerAction.slice(0, 800)}

DM NARRATION:
${input.dmNarration.slice(0, 2000)}

Update scene, facts, npc affection/disposition, and quest threads. JSON only:
{"scene":{...},"facts":["new fact"],"npcs":[{"id":"...","affection":0,"disposition":"...","lastSeen":"..."}],"threads":[...]}`

  try {
    await loadXaiFailover()
    let utility = resolveUtilityRoute()
    let run = await runMemoryModel(utility, system, prompt)
    attempts.push(run.attempt)

    if (run.attempt.status === "error" && utility.provider === "xai") {
      await markXaiCreditsExhausted()
      utility = resolveUtilityRoute()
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