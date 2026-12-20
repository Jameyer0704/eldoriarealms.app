import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createEmptyStoryMemory, parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"

export const gift = {
  rating: "pg13",
  id: "i-qa-chime",
  repo_id: "qa_test_chime",
  name: "Test chime",
  kind: "gift",
  rarity: "common",
  description: "A quiet chime.",
  lore: "The guild made it.",
}
export const practice = {
  rating: "pg13",
  id: "q-qa-practice",
  repo_id: "q_qa_practice",
  title: "Practice",
  kind: "side",
  repo_kind: "world",
  region: "harbor-estuary",
  summary: "Practice on the quay.",
  giver_npc_id: "freya-stonehelm",
  start_when: { type: "visit", location_id: "loc-qa-quay" },
  start_step_id: "qa-talk",
  steps: [
    {
      id: "qa-talk",
      title: "Speak",
      objective: "Talk to Freya",
      journal_text: "Meet Freya.",
      complete_when: { type: "talk", npc_id: "freya-stonehelm" },
      npc_ids: ["freya-stonehelm"],
      next: ["qa-listen"],
    },
    {
      id: "qa-listen",
      title: "Listen",
      objective: "Hear a note",
      journal_text: "Listen at dusk.",
      complete_when: { type: "check", skill: "Perception/Insight", dc: 12 },
      requires_time: ["dusk"],
      fail_forward: true,
      fail_forward_text: "The lamp blinks.",
      next: ["qa-decide"],
    },
    {
      id: "qa-decide",
      title: "Decide",
      objective: "Choose",
      journal_text: "Pick a tone.",
      complete_when: { type: "choice", decision_id: "qa-tone" },
      next: { branch: "qa-tone", options: { bright: [], low: ["qa-end"] } },
      choices: [
        { branch: "bright", text: "Ring the silver one.", sets_flags: ["qa_silver"] },
        { branch: "low", text: "Ring the copper one.", sets_flags: ["qa_copper"] },
      ],
    },
    {
      id: "qa-end",
      title: "Return",
      objective: "Speak",
      journal_text: "Return the copper bell.",
      complete_when: { type: "talk", npc_id: "freya-stonehelm" },
      next: [],
    },
  ],
  rewards: {
    xp: 95,
    gold: 20,
    bond: [{ npc_id: "freya-stonehelm", kind: "helped_goal" }],
    item_ids: ["i-qa-chime"],
    text: "Test reward.",
  },
}
export const invitation = {
  rating: "pg13",
  id: "q-qa-date",
  title: "A picnic",
  summary: "Ask about a picnic.",
  kind: "romance",
  region: "harbor-estuary",
  romance_npc_id: "freya-stonehelm",
  start_when: { type: "bond", stage: "friend", npc_id: "freya-stonehelm" },
  start_step_id: "qa-date",
  steps: [
    {
      id: "qa-date",
      title: "Invitation",
      objective: "Reply",
      journal_text: "Reply to Freya.",
      npc_ids: ["freya-stonehelm"],
      complete_when: { type: "choice", decision_id: "qa-picnic" },
      next: { branch: "qa-picnic", options: { lean_in: [], not_yet: [], friendship: [] } },
      choices: [
        { branch: "lean_in", text: "I'd love a date.", sets_flags: ["qa_date"] },
        { branch: "not_yet", text: "Maybe another day.", sets_flags: ["qa_pause"] },
        {
          branch: "friendship",
          text: "Friends only, please.",
          sets_flags: ["freya_romance_declined"],
        },
      ],
    },
  ],
  rewards: {
    xp: 15,
    gold: 0,
    bond: [{ npc_id: "freya-stonehelm", kind: "shared_moment" }],
    text: "Picnic.",
  },
}

export function line(id: string, context: string, conditions: Record<string, unknown> = {}) {
  return {
    id,
    npc_id: "freya-stonehelm",
    rating: "pg13",
    context,
    conditions,
    lines: [{ speaker: "npc", text: "QA " + id }],
  }
}
export const dialogue = [
  line("qa-hello", "quest:q-qa-practice", { quest_step: "qa-talk" }),
  line("qa-silver", "idle", { memory_flag: "qa_silver" }),
  line("qa-copper", "idle", { memory_flag: "qa_copper" }),
  line("qa-date", "romance:spark", {
    min_stage: "spark",
    player_initiated_or_accepted: true,
    romance_declined: false,
  }),
  {
    ...line("qa-mature", "romance:confidant", {
      min_stage: "confidant",
      mature_mode: true,
      player_initiated_or_accepted: true,
    }),
    rating: "mature",
  },
]

export function withPack<T>(
  read: (options: { contentRoot: string }) => T,
  override: { quests?: unknown[]; items?: unknown[]; dialogue?: unknown[] } = {},
): T {
  const contentRoot = mkdtempSync(join(tmpdir(), "eldoria-qa-"))
  try {
    for (const [kind, rows] of Object.entries({
      quests: [practice, invitation],
      items: [gift],
      dialogue,
      ...override,
    })) {
      mkdirSync(join(contentRoot, kind))
      writeFileSync(join(contentRoot, kind, "synthetic.json"), JSON.stringify(rows))
    }
    return read({ contentRoot })
  } finally {
    rmSync(contentRoot, { recursive: true, force: true })
  }
}

export function oldSave(): StoryMemory {
  const base = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const cast = ["ysra_venn", "freya_iron"].map((id) => ({
    ...base.npcs.find((n) => n.id === id)!,
    stage: id === "ysra_venn" ? ("acquaintance" as const) : ("spark" as const),
    affection: 6,
    trust: 4,
    tension: 1,
    romanceable: true,
  }))
  return {
    ...base,
    npcs: cast,
    companions: [],
    facts: ["synthetic fact"],
    scene: { ...base.scene, present: cast.map((n) => n.id), timeOfDay: "dusk" },
    quests: [
      {
        id: "q_legacy",
        title: "Older errand",
        kind: "side",
        status: "active",
        objectives: [],
        reward: "Old note.",
      },
    ],
  }
}
export const reload = (memory: StoryMemory) => parseStoryMemory(JSON.parse(JSON.stringify(memory)))!
