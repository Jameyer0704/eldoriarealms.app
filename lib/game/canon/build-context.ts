import type { CanonHeroPromptSlice, StoryMemoryWithCanon } from "@/lib/game/canon/types"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { LOCATIONS, resolveLocationId } from "@/lib/game/locations"
import { timeLabel } from "@/lib/game/world-clock"
import type { StoryMemory } from "@/lib/game/story-memory"
import { parsePinnedFacts } from "@/lib/game/pinned-facts"

export const CANON_CONTEXT_CHAR_CAP = 7200

export function buildCanonContext(
  memory: StoryMemory,
  hero: CanonHeroPromptSlice,
): string {
  const state = hydrateCanonFields(memory)
  const world = state.world
  const heroine = state.heroine
  const locId = resolveLocationId(state.scene.where) ?? world.currentLocationId
  const loc = LOCATIONS.find((l) => l.id === locId)
  const time = world.clock.time
  const atmosphere = loc
    ? time === "night" || time === "dusk"
      ? loc.atmosphereNight
      : loc.atmosphereDay
    : state.scene.where

  const activeWounds = heroine.wounds.filter((w) => !w.healed).slice(0, 6)
  const woundLine =
    activeWounds.length > 0
      ? activeWounds.map((w) => `${w.label} (${w.severity})`).join("; ")
      : "none"

  const pinned = parsePinnedFacts(state.pinnedFacts) ?? []
  const pinnedFacts = state.canonFacts.filter((f) => f.pinned)
  const weight3 = state.canonFacts
    .filter((f) => f.weight === 3 && !f.pinned)
    .slice(-6)
  const openVows = heroine.vows.filter((v) => v.status === "open").slice(0, 6)

  const bossLines = Object.values(world.bosses)
    .filter((b) => b.status === "active" || b.status.startsWith("phase"))
    .slice(0, 1)
    .map(
      (b) =>
        `Boss ${b.id}: ${b.status}, HP ${b.hpCurrent}/${b.hpMax}, phase ${b.phase}`,
    )

  const flagEntries = Object.entries(world.worldFlags).slice(0, 8)
  const activeQuests = state.quests.filter((q) => q.status === "active").slice(0, 3)

  let block = `## CANON STATE (engine truth)
Location: ${loc?.name ?? state.scene.where} | Room: ${world.currentRoomId} | ${timeLabel(time)} day ${world.clock.day}
Atmosphere: ${atmosphere}
Heroine: ${heroine.name} (${heroine.pronouns}) — ${heroine.appearanceSummary || "appearance unset"}
HP ${hero.hp}/${hero.maxHp} | AC ${hero.ac} | Slots: ${hero.spellSlotsLine}
Wounds: ${woundLine}
Dead NPCs (immutable): ${world.deadNpcIds.join(", ") || "none"}
World flags: ${flagEntries.map(([k, v]) => `${k}=${String(v)}`).join(", ") || "none"}
Active quests: ${activeQuests.map((q) => q.title).join("; ") || "none"}
${bossLines.length ? `Combat: ${bossLines.join("\n")}\n` : ""}Open vows: ${openVows.map((v) => v.text).join(" | ") || "none"}
Pinned facts: ${[...pinned.map((p) => p.text), ...pinnedFacts.map((f) => f.text)].join(" | ") || "none"}
Weight-3 facts: ${weight3.map((f) => f.text).join(" | ") || "none"}`

  if (world.clock.turnCount >= 6 && state.rollingSummary.text.trim()) {
    block += `\nRolling summary (through turn ${state.rollingSummary.throughTurn}): ${state.rollingSummary.text}`
    if (state.rollingSummary.openCliffhanger) {
      block += `\nCliffhanger: ${state.rollingSummary.openCliffhanger}`
    }
  }

  return truncateCanonBlock(block)
}

export function truncateCanonBlock(block: string): string {
  if (block.length <= CANON_CONTEXT_CHAR_CAP) return block
  return `${block.slice(0, CANON_CONTEXT_CHAR_CAP - 3)}...`
}

export const CANON_TAG_PROMPT = `### CANON TAGS (hidden — stripped before the player sees them)
[FACT: scope | subjectId_or_none | 1-3 | text≤120ch] (max 2/turn)
[WOUND: add|heal | id | severity | label]
[VOW: open|kept|broken | npcId | text≤100ch]
[FLAG: flagKey | true|false|string]
[BOSS: bossId | damage N | phase_trigger | spare | escape]
[ITEM_USED: storyItemId]
[QUEST: questId | stepId]
[CALLBACK: decisionId | consequence]`