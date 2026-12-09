import { initialNpcStates } from "@/lib/world/npc-cast"
import type { LoveInterestPreference } from "@/lib/game/character-meta"

export interface StoryMemoryThread {
  id: string
  title: string
  stakes: string
  status: "open" | "resolved"
}

export interface StoryMemoryNpc {
  id: string
  name: string
  role: string
  voice: string
  want: string
  secret: string
  gender: "woman" | "man" | "enby"
  romanceable: boolean
  affection: number
  disposition: string
  lastSeen: string
  spokeRecently?: boolean
}

export interface StoryMemoryScene {
  where: string
  present: string[]
  timeOfDay: string
  tension: 1 | 2 | 3 | 4 | 5
  beat: "quiet" | "rising" | "crisis" | "fallout"
}

export interface CampaignHook {
  threat: string
  patron: string
  secret: string
}

export interface StoryMemory {
  version: 1
  threads: StoryMemoryThread[]
  npcs: StoryMemoryNpc[]
  facts: string[]
  places: string[]
  scene: StoryMemoryScene
  hook?: CampaignHook
  recentOpeners: string[]
  player: {
    pronouns: string
    loveInterest: LoveInterestPreference
  }
}

export function createEmptyStoryMemory(input: {
  pronouns: string
  loveInterest: LoveInterestPreference
}): StoryMemory {
  return {
    version: 1,
    threads: [
      {
        id: "hollow_crown",
        title: "The Hollow Crown",
        stakes: "Eldoria's past is being erased; the Marches are ready to march.",
        status: "open",
      },
    ],
    npcs: initialNpcStates(),
    facts: [],
    places: ["Rivervale"],
    scene: {
      where: "Rivervale",
      present: [],
      timeOfDay: "dusk",
      tension: 2,
      beat: "rising",
    },
    recentOpeners: [],
    player: input,
  }
}

export function parseStoryMemory(raw: unknown): StoryMemory | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as StoryMemory
  if (o.version !== 1 || !Array.isArray(o.npcs)) return null
  return o
}

export function compactMemoryForPrompt(memory: StoryMemory): string {
  const npcLines = memory.npcs
    .slice(0, 12)
    .map(
      (n) =>
        `- ${n.name} (${n.voice}): ${n.disposition}, affection ${n.affection}, wants "${n.want}", last at ${n.lastSeen}`,
    )
    .join("\n")
  const threads = memory.threads
    .filter((t) => t.status === "open")
    .map((t) => `- ${t.title}: ${t.stakes}`)
    .join("\n")
  const facts = memory.facts.slice(-12).map((f) => `- ${f}`).join("\n")
  const hook = memory.hook
    ? `Hook — Threat: ${memory.hook.threat} | Patron: ${memory.hook.patron} | Secret: ${memory.hook.secret}`
    : ""
  const openers =
    memory.recentOpeners.length > 0
      ? `\nDo NOT reuse these recent opening lines or images:\n${memory.recentOpeners.map((l) => `• ${l}`).join("\n")}`
      : ""
  return `## STORY MEMORY
Scene: ${memory.scene.where} (${memory.scene.timeOfDay}, tension ${memory.scene.tension}/5, ${memory.scene.beat} beat). Present: ${memory.scene.present.join(", ") || "unknown"}.
${hook}
Open threads:
${threads || "(none)"}
NPCs:
${npcLines}
Established facts:
${facts || "(none)"}
Player identity: pronouns ${memory.player.pronouns}; romance preference: ${memory.player.loveInterest}.${openers}`
}

export function extractOpenerLine(narration: string): string {
  const stripped = narration.replace(/\*\*/g, "").trim()
  const first = stripped.split(/(?<=[.!?])\s+/)[0]?.trim() ?? stripped.slice(0, 120)
  return first.slice(0, 160)
}

export function pushRecentOpener(memory: StoryMemory, opener: string): StoryMemory {
  const next = [opener, ...memory.recentOpeners.filter((o) => o !== opener)].slice(0, 30)
  return { ...memory, recentOpeners: next }
}