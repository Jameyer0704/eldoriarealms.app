/** Main story act structure, chapters, milestone gates, and boss-defeat hooks (The Hollow Crown). */

export type MainStoryActId = "act_i" | "act_ii" | "act_iii" | "act_iv"

export interface MainStoryChapter {
  index: number
  title: string
  actId: MainStoryActId
  primaryRegionId: string
  branchFlag?: string
  bossDefeatFlag?: string
  milestoneQuestId?: string
}

export const MAIN_STORY_BRANCH_FLAGS = [
  "register_owner",
  "manor_pact",
  "rivervale_loyalty",
  "court_mask",
  "vault_truth",
  "frosthold_oath",
  "blade_bearer",
  "silkwood_toll",
  "vanguard_plan",
  "ending_choice",
] as const

export type MainStoryBranchFlag = (typeof MAIN_STORY_BRANCH_FLAGS)[number]

export const MAIN_STORY_ENDINGS = ["shatter", "remake", "sail_beyond"] as const

export const MAIN_STORY_CHAPTERS: MainStoryChapter[] = [
  {
    index: 1,
    title: "Last Crossing",
    actId: "act_i",
    primaryRegionId: "harbor_estuary",
    branchFlag: "register_owner",
    milestoneQuestId: "q_names_that_fade",
  },
  {
    index: 2,
    title: "The Buyer on the Cliffs",
    actId: "act_i",
    primaryRegionId: "harbor_estuary",
    branchFlag: "manor_pact",
    bossDefeatFlag: "boss_vane_done",
  },
  {
    index: 3,
    title: "The Lantern Bridge",
    actId: "act_i",
    primaryRegionId: "rivervale",
    branchFlag: "rivervale_loyalty",
    milestoneQuestId: "q_rv_bridge_ledger",
  },
  {
    index: 4,
    title: "The Glass Masquerade",
    actId: "act_ii",
    primaryRegionId: "llerivalen",
    branchFlag: "court_mask",
    bossDefeatFlag: "boss_malcor_done",
    milestoneQuestId: "q_ll_glass_masquerade",
  },
  {
    index: 5,
    title: "The Erased Bloodline",
    actId: "act_ii",
    primaryRegionId: "silvergale",
    branchFlag: "vault_truth",
    milestoneQuestId: "q_sg_vault_shard",
  },
  {
    index: 6,
    title: "Wolf-Oaths in the Snow",
    actId: "act_iii",
    primaryRegionId: "frosthold",
    branchFlag: "frosthold_oath",
    bossDefeatFlag: "boss_korr_done",
    milestoneQuestId: "q_fh_wolf_oath",
  },
  {
    index: 7,
    title: "The Blade That Remembers",
    actId: "act_iii",
    primaryRegionId: "emberforge",
    branchFlag: "blade_bearer",
    bossDefeatFlag: "boss_sola_done",
    milestoneQuestId: "q_ef_cindervow",
  },
  {
    index: 8,
    title: "The Price of a Story",
    actId: "act_iii",
    primaryRegionId: "silkwood",
    branchFlag: "silkwood_toll",
    bossDefeatFlag: "boss_briar_done",
    milestoneQuestId: "q_sw_story_price",
  },
  {
    index: 9,
    title: "War Drums at Cinderwatch",
    actId: "act_iv",
    primaryRegionId: "ashbound_marches",
    branchFlag: "vanguard_plan",
    milestoneQuestId: "q_am_cinderwatch",
  },
  {
    index: 10,
    title: "The Hollow Crown",
    actId: "act_iv",
    primaryRegionId: "ashbound_marches",
    bossDefeatFlag: "boss_vespera_done",
    milestoneQuestId: "q_am_hollow_crown",
  },
]

const CHAPTER_BY_INDEX = new Map(MAIN_STORY_CHAPTERS.map((c) => [c.index, c]))

export function chapterForIndex(index: number): MainStoryChapter | undefined {
  return CHAPTER_BY_INDEX.get(index)
}

export function mainStoryActForChapter(index: number): MainStoryActId | undefined {
  return chapterForIndex(index)?.actId
}

/** Reads `rollingSummary.chapterIndex` from canon memory (defaults to 1). */
export function readChapterIndex(memory: unknown): number {
  if (!memory || typeof memory !== "object") return 1
  const rolling = (memory as Record<string, unknown>).rollingSummary
  if (rolling && typeof rolling === "object") {
    const idx = (rolling as { chapterIndex?: unknown }).chapterIndex
    if (typeof idx === "number" && idx >= 1 && idx <= 10) return idx
  }
  return 1
}

export function readWorldFlags(memory: unknown): string[] {
  if (!memory || typeof memory !== "object") return []
  const world = (memory as Record<string, unknown>).world
  if (world && typeof world === "object") {
    const raw = (world as { worldFlags?: unknown }).worldFlags
    if (Array.isArray(raw)) {
      return raw.filter((f): f is string => typeof f === "string")
    }
    if (raw && typeof raw === "object") {
      return Object.entries(raw)
        .filter(([, value]) => value === true)
        .map(([key]) => key)
    }
  }
  const questFlags = (memory as Record<string, unknown>).questFlags
  if (Array.isArray(questFlags)) {
    return questFlags.filter((f): f is string => typeof f === "string")
  }
  return []
}

export interface BossDefeatHookResult {
  flags: string[]
  suggestedChapterIndex?: number
}

/** Apply boss-defeat world flag and optionally bump chapter when the boss gates the next act beat. */
export function applyBossDefeatHook(
  flags: string[],
  bossFlag: string,
  currentChapterIndex: number,
): BossDefeatHookResult {
  const next = flags.includes(bossFlag) ? flags : [...flags, bossFlag]
  const chapter = MAIN_STORY_CHAPTERS.find((c) => c.bossDefeatFlag === bossFlag)
  if (!chapter) return { flags: next }
  if (currentChapterIndex < chapter.index) {
    return { flags: next, suggestedChapterIndex: chapter.index }
  }
  return { flags: next }
}

export function milestoneGatePassed(
  memory: unknown,
  chapter: MainStoryChapter,
  completedQuestIds: Set<string>,
): boolean {
  if (chapter.milestoneQuestId && !completedQuestIds.has(chapter.milestoneQuestId)) {
    return false
  }
  if (chapter.bossDefeatFlag) {
    const flags = readWorldFlags(memory)
    if (!flags.includes(chapter.bossDefeatFlag)) return false
  }
  if (chapter.branchFlag) {
    const flags = readWorldFlags(memory)
    if (!flags.includes(chapter.branchFlag)) return false
  }
  return true
}

export function canAdvanceToChapter(
  memory: unknown,
  targetChapter: number,
  completedQuestIds: Set<string>,
): boolean {
  if (targetChapter < 1 || targetChapter > 10) return false
  const current = readChapterIndex(memory)
  if (targetChapter <= current) return true
  if (targetChapter > current + 1) return false
  const prev = chapterForIndex(current)
  if (!prev) return targetChapter === 1
  return milestoneGatePassed(memory, prev, completedQuestIds)
}

export function branchOutcomeRecorded(memory: unknown, flag: MainStoryBranchFlag): boolean {
  return readWorldFlags(memory).includes(flag)
}
