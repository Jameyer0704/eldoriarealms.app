"use server"

import { placeLabel } from "@/lib/game/place-label"
import { harborDoorAlreadyHere, harborDoorJourney } from "@/lib/game/harbor-door"
import { exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { talkDialogueNpcId } from "@/lib/world2d/npc/dialogue-request"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { typedMapTravelDestination } from "@/lib/game/explore/map-travel-action"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import { buildExplorePromptBlock } from "@/lib/game/explore/explore-prompt-block"
import { authoredGreetingPrompt } from "@/lib/world2d/npc/greeting-prompt"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { activeEncounter } from "@/lib/game/explore/combat-memory"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import {
  commitHarborDoorArrivalInMemory,
  commitResolvedExploreArrival,
  plainDoorJourney,
  confirmMapArrivalInMemory,
  pendingArrivalFromExploreRequest,
  type ResolvedExploreArrival,
} from "@/lib/game/explore/travel-resolve"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { serializeRelationshipState } from "@/lib/game/bonds/relationship-save"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { sameLocationId } from "@/lib/game/location-id"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { creditQuestCompletions } from "@/lib/game/quests/completion-credit"
import { readQuestFlags } from "@/lib/game/quests/progress"
import { savedScene } from "@/lib/game/saved-scene"
import { db } from "@/lib/db/index"
import { players, gameSessions, gameEvents, gameEngineOutputs, inventory } from "@/lib/db/schema"
import {
  requireSignedInAccount,
  isAdultAccount,
  isAdultUserId,
  isGuest,
} from "@/lib/auth"
import { assertSessionAccess } from "@/lib/auth/assert-session-access"
import { billableUserId, isAnonymousEmail } from "@/lib/billing/party-quota"
import { user } from "@/lib/db/schema"
import {
  isKicked,
  isPlayerFacingCondition,
  isPlayerMuted,
  parsePartyGate,
} from "@/lib/game/party-gate"
import { recoverDmOutput } from "@/lib/game/dm-output"
import { clearFailedAttemptForRetry, discardUnansweredPlayerAction, voidFailedDmTurn } from "@/lib/game/dm-turn-void"
import { narrationProviderOptions } from "@/lib/ai/openrouter-reasoning"
import { checkAiQuota, recordAiCall, spendCredits, updateAiCallCost } from "@/lib/billing/quota"
import {
  evaluateSpendBreaker,
  SPEND_BREAKER_GLOBAL_MESSAGE,
} from "@/lib/billing/spend-breaker"
import { estimateAiCallCostMicrocents } from "@/lib/billing/ai-cost-rates"
import type { Tier } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { advanceCourt, courtGuidance, savedPostscript } from "@/lib/game/court-postscript"
import { readCourtRecord } from "@/lib/game/court-record"
import { restoreCourtRecord } from "@/app/actions/tideglass-actions"
import { isTideComplete, readTide, tideView } from "@/lib/game/tideglass"
import { arrivalAt } from "@/lib/game/arrival"
import { eq, and, desc, inArray, lt, or, sql as sqlOp } from "drizzle-orm"
import { claimMatches, releaseSavedCheck, rollTurn, type RollClaim, type SavedCheck } from "@/lib/game/roll-turn"
import { acceptDiceFollowUp, fallbackDiceOutcome } from "@/lib/game/dice-follow-up"
import { clientActionAlreadyResolved, keepFreshClientActionId, readLastClientActionId } from "@/lib/game/client-action"
import type { DiceRoll, GameEvent } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { generateText, streamText } from "ai"
import { createHash, randomUUID } from "crypto"
import { roll as rollDiceRoll } from "@/lib/game/dice"
import { parseRollRequest } from "@/lib/game/roll-request"
import { saveProgression } from "@/lib/game/save-progression"
import { maxCastableSpellLevel } from "@/lib/game/spell-slots"
import { rollHitPointIncrease, xpForAward, proficiencyBonus as calcProficiencyBonus , shouldLevelUp } from "@/lib/game/progression"
import { slotsForLevel } from "@/lib/game/spell-slots"
import {
  getTextModelId,
  hasDmNarrationConfigured,
  hasXAI,
  resolveMatureFallbackRoute,
  resolveMatureXaiRoute,
  resolveNarrationRoute,
  resolveUtilityRoute,
  textProviderOptions,
  type NarrationRoute,
} from "@/lib/ai/provider"
import {
  assertDmCompletion,
  DM_EMPTY_COMPLETION,
  isBlankDmCompletion,
  isTruncatedDmCompletion,
} from "@/lib/ai/dm-completion"
import {
  isXaiCreditFailure,
  loadXaiFailover,
  markXaiCreditsExhausted,
  shouldSkipXai,
} from "@/lib/ai/xai-failover"
import {
  AI_NOT_CONFIGURED,
  DEFAULT_MATURE_CRAFT,
  FICTION_ABSOLUTE_LIMITS,
  parseMatureCraft,
  STORY_INIT_FAILED,
} from "@/lib/ai/content-mode"
import { releaseNarration } from "@/lib/ai/mature-prompt-guard"
import { getMatureTurnMeter } from "@/lib/ai/mature-turn-meter"
import {
  resolveNarrationContentContext,
  type NarrationContentContext,
} from "@/lib/ai/narration-content-resolve"
import type { RegionGateRequest } from "@/lib/ai/mature-explicit-gate"
import { readMatureOptIn } from "@/lib/mature/mature-opt-in"
import { headers } from "next/headers"
import {
  buildCurrentUserMessage,
  buildDmChatHistory,
  buildDmSystemPrompt,
} from "@/lib/ai/dm-context"
import { storyMemoryFromDb, updateStoryMemoryFromTurn } from "@/lib/ai/story-memory-updater"
import {
  applyCanonTags,
  bumpCanonTurnCount,
  canonHydrateHeroFields,
  hydrateCanonFields,
  type ParseCanonTagsResult,
  validateTurnAgainstCanon,
} from "@/lib/game/canon"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { applyBondTagsToMemory, applyRomanceDecline } from "@/lib/game/bonds"
import type { ParsedBondTag } from "@/lib/game/bonds/types"
import { MILESTONE_BUTTONS } from "@/lib/game/bonds/milestone-copy"
import {
  applyMoveTagsToMemory,
  parseMoveTags,
} from "@/lib/game/location-presence"
import {
  clockAfterPlayerTurns,
  readWorldClock,
  TURNS_PER_CLOCK_STEP,
} from "@/lib/game/world-clock"
import { STORY_ITEMS, storyItemById } from "@/lib/content/story-items"
import { buildStoryInventoryProperties } from "@/lib/game/story-item-inventory"
import { resolveMapArrival, travelGuidance, worldView } from "@/lib/game/world-view"
import {
  parseDifficultyMode,
  recoverFromDefeat,
  scaleIncomingDamage,
  type DifficultyMode,
} from "@/lib/game/difficulty"
import type { LoveInterestPreference } from "@/lib/game/character-meta"
import { ELDORIA_CENTRAL_MYSTERY } from "@/lib/world/eldoria-bible"
import {
  STORY_INIT_LEGACY_PREP_MESSAGE,
  STORY_INIT_LOCK_MESSAGE,
  STORY_INIT_LOCK_TTL_MS,
  isStoryInitLockFresh,
  isStoryInitLockMessage,
} from "@/lib/game/story-init-lock"
import { logDmTtft } from "@/lib/ai/ttft"
import { cachedTokensFromUsage } from "@/lib/ai/usage-cache"
import { ITEM_BY_NAME, lookupItem } from "@/lib/content/items"
import { portForLocation } from "@/lib/game/arrival"
import { courtArrival } from "@/lib/game/court-arrival"
import { harborOpeningFallback, openingForHarborPort } from "@/lib/game/opening-pipeline"
import { OPENING_DM_WORD_CAP } from "@/lib/game/opening-prologue"
import {
  applyStarterScenario,
  openingFallbackFor,
  openingSceneLine,
  sanitizeStarterScenarioId,
  starterScenarioById,
} from "@/lib/game/starter-scenarios"
import { parseArchivedAt } from "@/lib/game/campaign-library"
import {
  applyCustomWorld,
  customWorldFallback,
  customWorldOpeningGuidance,
  customWorldSceneLine,
  parseCustomWorld,
} from "@/lib/game/custom-world"
import { approachLabel, approachPromptLine, sanitizeApproach } from "@/lib/game/approach"
import { sanitizeField, sanitizePlayerAction } from "@/lib/ai/sanitize"
import {
  decodeNarrationMessage,
  encodeNarrationMessage,
  parseStakedChoice,
} from "@/lib/game/dm-choices"
import { formatPlainDiceSummary } from "@/lib/game/dice-summary"
import { logger } from "@/lib/logger"
import { lookupCanonicalItem, CANONICAL_CLASSES } from "@/lib/game/content"
import {
  buildRomancePreferenceGuidance,
  characterMetaFromConditions,
  formatCharacterIdentityForPrompt,
  visibleConditions,
} from "@/lib/game/character-meta"
import { companionCueFromMeta, memorySeedFromMeta } from "@/lib/game/appearance"
import { heroMemoryFields } from "@/lib/game/prompt-hero-card"
import { fictionLimitViolation, FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"
import { bannedClicheHits } from "@/lib/game/repetition"
import { nestTurnSnapshot, memoryWithoutTurnSnapshot } from "@/lib/game/turn-snapshot"
import { replaceBookmarks } from "@/lib/game/story-bookmarks"
import { applyFreshPacingNote, parsePacingNote } from "@/lib/game/pacing-note"
import { applyFreshPinnedFacts, parsePinnedFacts } from "@/lib/game/pinned-facts"
import { applyFreshDmLength, parseDmLength } from "@/lib/game/dm-length"
import { applyFreshPlayerNotes, parsePlayerNotes } from "@/lib/game/player-notes"
import { applyFreshTurnReactions, parseTurnReactions } from "@/lib/game/turn-reactions"
import type { PlayerSheetSnapshot } from "@/lib/game/turn-snapshot"
import {
  backgroundSkillBonuses,
  buildStoryBackgroundGuidance,
  buildStoryHeartGuidance,
} from "@/lib/game/story-picks"

function getClassFeaturesSummary(character_class: string, level: number, chaMod?: number): string {
  const chaBonus = chaMod ?? 0
  const features: Record<string, string[]> = {
    Fighter: [
      "Fighting Style (chosen at creation)",
      level >= 2 ? "Action Surge (1/short rest): Take one additional action" : "",
      level >= 3 ? "Martial Archetype features" : "",
      level >= 5 ? "Extra Attack (2 attacks per Attack action)" : "",
      level >= 7 ? "Indomitable (reroll failed save 1/long rest)" : "",
    ],
    Wizard: [
      "Spellcasting (INT based, spell slots by level)",
      "Arcane Recovery: Recover spell slots on short rest",
      level >= 2 ? "Arcane Tradition subclass features" : "",
      level >= 5 ? "3rd-level spells available" : "",
    ],
    Rogue: [
      "Sneak Attack: Extra damage when you have advantage or ally adjacent",
      "Thieves' Cant: Secret language",
      level >= 2 ? "Cunning Action (bonus: Dash, Disengage, Hide)" : "",
      level >= 3 ? "Roguish Archetype features" : "",
      level >= 5 ? "Uncanny Dodge: Halve attack damage as reaction" : "",
      level >= 7 ? "Evasion: No damage on successful DEX save, half on fail" : "",
    ],
    Cleric: [
      "Spellcasting (WIS based)",
      "Divine Domain features",
      level >= 2 ? "Channel Divinity: Turn Undead" : "",
      level >= 5 ? "Destroy Undead (CR ½ or lower)" : "",
    ],
    Barbarian: [
      `Rage (${Math.min(2 + Math.max(0, Math.floor((level - 1) / 4)), 6)}/long rest): Advantage on STR checks, +2 damage, resistance to physical damage`,
      "Unarmored Defense: AC = 10 + DEX + CON (no armor)",
      level >= 2 ? "Reckless Attack: Advantage on attacks, enemies have advantage vs you" : "",
      level >= 2 ? "Danger Sense: Advantage on DEX saves vs visible threats" : "",
      level >= 3 ? "Primal Path features" : "",
      level >= 5 ? "Extra Attack + Fast Movement (+10ft speed not raging)" : "",
      level >= 7 ? "Feral Instinct: Advantage on Initiative, can rage to act when surprised" : "",
    ],
    Ranger: [
      "Favored Enemy: Advantage on checks to track/recall info about chosen type",
      "Natural Explorer: Expertise in chosen terrain",
      level >= 2 ? "Fighting Style + Spellcasting (WIS based)" : "",
      level >= 3 ? "Ranger Archetype features + Primeval Awareness" : "",
      level >= 5 ? "Extra Attack" : "",
    ],
    Paladin: [
      "Divine Sense: Detect celestials/fiends/undead (CHA mod + 1)/long rest",
      "Lay on Hands: Healing pool of 5×level HP",
      level >= 2 ? "Fighting Style + Spellcasting (CHA based)" : "",
      level >= 2 ? "Divine Smite: Expend spell slot on hit for 2d8+1d8/slot radiant damage" : "",
      level >= 3 ? "Divine Health: Immune to disease + Sacred Oath features" : "",
      level >= 5 ? "Extra Attack" : "",
      level >= 6 ? "Aura of Protection: +CHA mod to all saves (10ft radius)" : "",
    ],
    Bard: [
      "Spellcasting (CHA based)",
      `Bardic Inspiration (d${level < 5 ? "6" : level < 10 ? "8" : "10"}): Grant inspiration die to creature (${Math.max(1, chaBonus)} uses/long rest)`,
      level >= 2 ? "Jack of All Trades: Add half proficiency to non-proficient ability checks" : "",
      level >= 2 ? "Song of Rest: Bonus healing on short rests" : "",
      level >= 3 ? "Bard College features + Expertise" : "",
      level >= 5 ? "Font of Inspiration: Regain Bardic Inspiration on short rest" : "",
    ],
    Sorcerer: [
      "Spellcasting (CHA based)",
      "Sorcerous Origin features",
      level >= 2 ? "Font of Magic: Sorcery Points for flexible spell casting" : "",
      level >= 3 ? "Metamagic: Modify spells (Careful, Distant, Empowered, Extended, Heightened, Quickened, Subtle, Twinned)" : "",
    ],
    Warlock: [
      "Pact Magic (CHA based, short rest recovery, all slots same level)",
      "Eldritch Invocations: Special abilities",
      "Otherworldly Patron features",
      level >= 3 ? "Pact Boon chosen" : "",
    ],
    Druid: [
      "Spellcasting (WIS based)",
      "Wild Shape: Transform into beasts (CR limit by level)",
      level >= 2 ? "Druid Circle features" : "",
    ],
    Monk: [
      `Ki Points: ${level} points/long rest for special moves`,
      "Unarmored Defense: AC = 10 + DEX + WIS",
      "Martial Arts: Use DEX for unarmed/monk weapons, bonus unarmed strike",
      level >= 2 ? "Flurry of Blows (2 ki): 2 bonus unarmed strikes" : "",
      level >= 2 ? "Patient Defense (1 ki): Dodge as bonus action" : "",
      level >= 2 ? "Step of the Wind (1 ki): Disengage/Dash as bonus, jump doubled" : "",
      level >= 3 ? "Monastic Tradition features + Deflect Missiles" : "",
    ],
  }

  const classFeatures = features[character_class] || ["Standard adventurer abilities"]
  return classFeatures.filter(Boolean).map((f) => `  - ${f}`).join("\n")
}

export async function getGameEvents(session_id: string) {
  await assertSessionAccess(session_id)

  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(gameEvents.created_at, gameEvents.id)

  return events.filter((e) => e.event_type !== "moderation_report")
}

export async function getGameEventsSince(session_id: string, cursor?: string | null) {
  await assertSessionAccess(session_id)

  if (!cursor) {
    return []
  }

  const events = await db.select().from(gameEvents)
    .where(and(
      eq(gameEvents.session_id, session_id),
      sqlOp`${gameEvents.created_at} > ${cursor}`
    ))
    .orderBy(gameEvents.created_at, gameEvents.id)

  return events.filter((e) => e.event_type !== "moderation_report")
}

async function addGameEvent(
  session_id: string,
  event_type:
    | "narration"
    | "combat"
    | "player_action"
    | "system"
    | "dice_roll"
    | "loot"
    | "level_up",
  message: string,
  playerId?: string,
  diceData?: unknown,
): Promise<void> {
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type,
    message,
    player_id: playerId || null,
    dice_data: diceData || null,
  })

  revalidatePath(`/game/${session_id}`)
}

async function latestPlayEventType(sessionId: string): Promise<string | null> {
  const [row] = await db
    .select({ event_type: gameEvents.event_type })
    .from(gameEvents)
    .where(and(
      eq(gameEvents.session_id, sessionId),
      inArray(gameEvents.event_type, ["narration", "player_action", "dice_roll"]),
    ))
    .orderBy(desc(gameEvents.created_at), desc(gameEvents.id))
    .limit(1)
  return row?.event_type ?? null
}

async function rememberClientActionId(sessionId: string, actionId: string | undefined): Promise<void> {
  const id = actionId?.trim()
  if (!id) return
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!row) return
    const current =
      row.story_memory && typeof row.story_memory === "object" && !Array.isArray(row.story_memory)
        ? (row.story_memory as Record<string, unknown>)
        : {}
    await tx
      .update(gameSessions)
      .set({
        story_memory: { ...current, lastClientActionId: id },
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
  })
}

async function persistDiceFallbackIfClaimed(
  sessionId: string,
  playerId: string,
  claim: RollClaim,
  roll: { purpose?: string; total: number; dc?: number; success?: boolean },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const { turn } = await lockedCheck(tx, sessionId)
    if (!claimMatches(turn, claim)) return false
    await tx.insert(gameEvents).values({
      id: randomUUID(),
      session_id: sessionId,
      event_type: "narration",
      message: fallbackDiceOutcome(roll),
      player_id: playerId,
    })
    return true
  })
}

/**
 * Apply a death-save result atomically. Returns the outcome message (or null
 * when the character is not dying — stale/invalid DM tags are ignored).
 * count 2 = natural 20/1 double effect.
 */
async function applyDeathSave(
  playerId: string,
  result: "success" | "failure",
  count: 1 | 2,
  recovery: { mode: DifficultyMode; rescuesUsed: number },
): Promise<{ message: string; died: boolean; rescuesUsed?: number } | null> {
  return db.transaction(async (tx) => {
    const [dp] = await tx.select().from(players).where(eq(players.id, playerId)).for("update")
    if (!dp || !dp.is_dying) return null

    const newSuccesses = dp.death_save_successes + (result === "success" ? count : 0)
    const newFailures = dp.death_save_failures + (result === "failure" ? count : 0)

    if (newSuccesses >= 3) {
      await tx.update(players)
        .set({
          is_dying: false,
          hit_points: 1,
          death_save_successes: 0,
          death_save_failures: 0,
          updated_at: new Date(),
        })
        .where(eq(players.id, dp.id))
      return { message: `**${dp.character_name} stabilizes and clings to life with 1 HP!**`, died: false }
    }
    if (newFailures >= 3) {
      const defeat = recoverFromDefeat({
        mode: recovery.mode,
        characterName: dp.character_name ?? "The hero",
        maxHitPoints: dp.max_hit_points,
        rescuesUsed: recovery.rescuesUsed,
      })
      await tx.update(players)
        .set({
          is_dying: false,
          hit_points: defeat.hitPoints,
          death_save_successes: 0,
          death_save_failures: 0,
          updated_at: new Date(),
        })
        .where(eq(players.id, dp.id))
      return {
        message: defeat.message,
        died: false,
        rescuesUsed: defeat.rescuesUsed,
      }
    }
    await tx.update(players)
      .set({
        death_save_successes: newSuccesses,
        death_save_failures: newFailures,
        updated_at: new Date(),
      })
      .where(eq(players.id, dp.id))
    return {
      message: `Death save ${result}${count === 2 ? " (×2)" : ""}: ${newSuccesses} success(es) / ${newFailures} failure(s)`,
      died: false,
    }
  })
}

async function persistPlayerRescuesUsed(session_id: string, rescuesUsed: number): Promise<void> {
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
  if (!session) return
  const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  const base = storyMemoryFromDb(session.story_memory, fallback)
  const next: StoryMemory = {
    ...base,
    player: { ...base.player, rescuesUsed },
  }
  await db
    .update(gameSessions)
    .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(eq(gameSessions.id, session_id))
}

function campaignMemoryFromSession(session: {
  story_memory: Record<string, unknown> | null
}): StoryMemory {
  const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  return storyMemoryFromDb(session.story_memory, fallback)
}

function unchangedCraft(memory: Record<string, unknown> | null | undefined) {
  const player = memory?.player as Record<string, unknown> | undefined
  return sqlOp`coalesce(${gameSessions.story_memory} #> '{player,craft}', 'null'::jsonb)
    = ${JSON.stringify(player?.craft ?? null)}::jsonb`
}

// A competing tab may start or finish an encounter while we prepare a story turn.
function unchangedCombat(memory: Record<string, unknown> | null) {
  const explore = memory?.explore as Record<string, unknown> | undefined
  return sqlOp`coalesce(${gameSessions.story_memory} #> '{explore,combat}', 'null'::jsonb)
      = ${JSON.stringify(explore?.combat ?? null)}::jsonb
    AND coalesce(${gameSessions.story_memory}->'questFlags', 'null'::jsonb)
      = ${JSON.stringify(memory?.questFlags ?? null)}::jsonb`
}

async function captureTurnSnapshot(
  session_id: string,
  playerId: string,
  choice?: StoryMemory["lastChoice"],
  expectedTide?: StoryMemory["tideglass"],
): Promise<string | undefined> {
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
  if (!session) return
  if (activeEncounter(session.story_memory)) throw new Error("COMBAT_ACTIVE")
  const [player] = await db.select().from(players).where(eq(players.id, playerId))
  if (!player) return

  const itemRows = await db
    .select({ id: inventory.id })
    .from(inventory)
    .where(eq(inventory.player_id, playerId))
  const inventoryIds = itemRows.map((r) => r.id)

  const [latestEvent] = await db
    .select({ id: gameEvents.id })
    .from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(desc(gameEvents.created_at), desc(gameEvents.id))
    .limit(1)

  const meta = characterMetaFromConditions(Array.isArray(player.conditions) ? player.conditions : [])
  const fallback = createEmptyStoryMemory({
    pronouns: meta?.pronouns ?? "she/her",
    loveInterest: meta?.loveInterest ?? "anyone",
  })
  const base = storyMemoryFromDb(session.story_memory, fallback)
  if (expectedTide && JSON.stringify(expectedTide) !== JSON.stringify(base.tideglass)) {
    throw new Error("TURN_UNCONFIRMED")
  }
  const memory = memoryWithoutTurnSnapshot(base)

  const spell_slots = (player.spell_slots ?? {}) as Record<string, number>
  const spell_slots_max = (player.spell_slots_max ?? {}) as Record<string, number>
  const conditions = Array.isArray(player.conditions) ? player.conditions : []

  const sheet: PlayerSheetSnapshot = {
    hit_points: player.hit_points,
    max_hit_points: player.max_hit_points,
    experience_points: player.experience_points,
    level: player.level,
    gold: player.gold,
    location: player.location,
    spell_slots: { ...spell_slots },
    spell_slots_max: { ...spell_slots_max },
    conditions: [...conditions],
    is_dying: player.is_dying,
    death_save_successes: player.death_save_successes,
    death_save_failures: player.death_save_failures,
    inventoryIds,
  }

  const [freshRow] = await db
    .select({ story_memory: gameSessions.story_memory })
    .from(gameSessions)
    .where(eq(gameSessions.id, session_id))
    .limit(1)
  const freshMemory = storyMemoryFromDb(freshRow?.story_memory, fallback)
  const next = applyFreshTurnReactions(
    applyFreshPlayerNotes(
      applyFreshDmLength(
        applyFreshPinnedFacts(
          applyFreshPacingNote(
            replaceBookmarks(
              nestTurnSnapshot(memory, {
                capturedAt: new Date().toISOString(),
                priorEventId: latestEvent?.id ?? null,
                memory,
                player: sheet,
              }),
              freshMemory.bookmarks,
            ),
            freshMemory.pacingNote,
          ),
          freshMemory.pinnedFacts,
        ),
        freshMemory.dmLength,
      ),
      freshMemory.playerNotes,
    ),
    freshMemory.turnReactions,
  )
  // Attach the choice to this turn, leaving the nested pre-choice memory intact.
  if (choice) next.lastChoice = choice
  next.player = { ...next.player, craft: freshMemory.player.craft }

  // A second tab can finish a crossing while this tab prepares a snapshot.
  // Never replace that decision with a stale pre-turn copy.
  const [captured] = await db
    .update(gameSessions)
    .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(and(
      eq(gameSessions.id, session_id),
      base.tideglass ? sqlOp`${gameSessions.story_memory}->'tideglass' = ${JSON.stringify(session.story_memory?.tideglass)}::jsonb` : undefined,
      unchangedCraft(freshRow?.story_memory),
      unchangedCombat(session.story_memory),
      base.courtRecord ? sqlOp`${gameSessions.story_memory}->'courtRecord' = ${JSON.stringify(base.courtRecord)}::jsonb` : undefined,
      base.tideglass ? sqlOp`(${gameSessions.story_memory}->'lastTurn'->>'capturedAt') is not distinct from ${base.lastTurn?.capturedAt ?? null}::text` : undefined,
    )).returning({ id: gameSessions.id })
  if (!captured) throw new Error("TURN_UNCONFIRMED")
  return next.lastTurn?.capturedAt
}

interface DMCallResult {
  text: string
  modelName: string
  provider: "xai" | "openrouter"
  promptTokens?: number
  completionTokens?: number
  cachedTokens?: number
}

async function prepareNarrationContentForSession(input: {
  userId: string
  sessionId: string
  sessionContentMode: string | null | undefined
  actorAdult: boolean
  everySeatAdult: boolean
  storyMemory: StoryMemory
}): Promise<NarrationContentContext> {
  const meter = getMatureTurnMeter()
  const [guest, matureOptIn, siteMetrics, beatCounts, headerList] = await Promise.all([
    isGuest(),
    readMatureOptIn(input.userId),
    meter.loadSiteMetrics(),
    meter.loadTaleBeatCounts(input.sessionId),
    headers(),
  ])
  const regionReq: RegionGateRequest = {
    headers: headerList,
    stripeBillingState: null,
  }
  const craft = parseMatureCraft(input.storyMemory.player.craft) ?? undefined
  return resolveNarrationContentContext({
    isGuest: guest,
    isAdult: input.actorAdult,
    accountMatureOptIn: matureOptIn.enabled,
    hasRecordedMatureAttestation: matureOptIn.attestedAt != null,
    sessionContentMode: input.sessionContentMode,
    everySeatAdult: input.everySeatAdult,
    actorAdult: input.actorAdult,
    craft,
    regionReq,
    beatCounts,
    siteMetrics,
  })
}

async function callDungeonMasterAI(
  session_id: string,
  player_id: string,
  action: string,
  narration: NarrationContentContext,
  _tier: Tier = "free",
  onDelta?: (text: string) => void,
  approach?: string,
  exploreVolatile?: string,
  onStreamReset?: () => void,
): Promise<DMCallResult> {
  const nsfwMode = narration.contentMode === "mature"
  // One round trip for the context the prompt needs. These used to run one
  // after another, so the model could not start until the slowest of four
  // queries had each paid a database hop.
  const [[player], [session], allPlayers, recentEvents] = await Promise.all([
    db.select().from(players).where(eq(players.id, player_id)),
    db.select().from(gameSessions).where(eq(gameSessions.id, session_id)),
    db.select().from(players).where(eq(players.session_id, session_id)),
    db.select().from(gameEvents)
      .where(eq(gameEvents.session_id, session_id))
      .orderBy(desc(gameEvents.created_at), desc(gameEvents.id))
      .limit(20),
  ])
  if (!player) throw new Error("Player not found")

  const partyInfo = allPlayers
    .map((p) => {
      let spellList: string[] = []
      if (p.spells) {
        try {
          spellList = typeof p.spells === "string" ? JSON.parse(p.spells) : p.spells as string[]
        } catch (err) {
          logger.warn("spell_list_parse_failed", { playerId: p.id, err: String(err) })
          spellList = []
        }
      }
      const dyingStr = p.is_dying ? ` ⚠️ DYING (${p.death_save_successes} successes / ${p.death_save_failures} failures)` : ""
      const conditionsArr = visibleConditions(Array.isArray(p.conditions) ? p.conditions : [])
      const condStr = conditionsArr.length > 0 ? ` Conditions: ${conditionsArr.join(", ")}` : ""
      return `- ${sanitizeField(p.character_name) || "Unnamed"}: Level ${p.level} ${p.character_race} ${p.character_class} (${p.background || "Unknown"} background, ${p.alignment || "Neutral"})
  HP: ${p.hit_points}/${p.max_hit_points}${dyingStr}, Gold: ${p.gold}
  Location: ${placeLabel(sanitizeField(p.location) || "Rivervale")}
  AC: ${p.armor_class}, Initiative Modifier: +${Math.floor((p.dexterity - 10) / 2)}
  Stats: STR ${p.strength}, DEX ${p.dexterity}, CON ${p.constitution}, INT ${p.intelligence}, WIS ${p.wisdom}, CHA ${p.charisma}
  ${spellList.length > 0 ? `Known Spells: ${spellList.join(", ")}` : ""}${condStr}`
    })
    .join("\n")

  const storyMemoryChars = tierLimits(_tier).storyMemoryChars
  const storySummary = (session?.story_summary ?? "").slice(0, storyMemoryChars)

  const strMod = Math.floor((player.strength - 10) / 2)
  const dexMod = Math.floor((player.dexterity - 10) / 2)
  const intMod = Math.floor((player.intelligence - 10) / 2)
  const wisMod = Math.floor((player.wisdom - 10) / 2)
  const chaMod = Math.floor((player.charisma - 10) / 2)

  const activeMetaForPrompt = characterMetaFromConditions(Array.isArray(player.conditions) ? player.conditions : [])
  const romanceGuidance = buildRomancePreferenceGuidance(activeMetaForPrompt, nsfwMode)
  const storyBgGuidance = buildStoryBackgroundGuidance(activeMetaForPrompt, player)
  const storyHeartGuidance = buildStoryHeartGuidance(activeMetaForPrompt, player)
  const bgSkillBonuses = backgroundSkillBonuses(activeMetaForPrompt, player)

  const profBonus = calcProficiencyBonus(player.level)

  // Build the skill-modifier block from stored proficient_skills
  const proficientSkills: string[] = Array.isArray(player.proficient_skills) ? player.proficient_skills : []
  const SKILL_ABILITY_MAP: Record<string, number> = {
    Acrobatics: dexMod, "Animal Handling": wisMod, Arcana: intMod,
    Athletics: strMod, Deception: chaMod, History: intMod,
    Insight: wisMod, Intimidation: chaMod, Investigation: intMod,
    Medicine: wisMod, Nature: intMod, Perception: wisMod,
    Performance: chaMod, Persuasion: chaMod, Religion: intMod,
    "Sleight of Hand": dexMod, Stealth: dexMod, Survival: wisMod,
  }
  const skillBlock = Object.entries(SKILL_ABILITY_MAP)
    .map(([skill, abilMod]) => {
      const isProficient = proficientSkills.includes(skill)
      const bgBonus = bgSkillBonuses[skill] ?? 0
      const total = abilMod + (isProficient ? profBonus : 0) + bgBonus
      const tags = [
        isProficient ? "prof" : null,
        bgBonus ? `bg +${bgBonus}` : null,
        skill === "Persuasion" && bgSkillBonuses.Persuasion ? "charm" : null,
      ]
        .filter(Boolean)
        .join(", ")
      return `  ${skill}: ${total >= 0 ? "+" : ""}${total}${tags ? ` (${tags})` : ""}`
    })
    .join("\n")

  // Spell slots summary for the prompt
  const spellSlotsObj = (player.spell_slots && typeof player.spell_slots === "object" && !Array.isArray(player.spell_slots))
    ? player.spell_slots as Record<string, number>
    : {}
  const spellSlotsMaxObj = (player.spell_slots_max && typeof player.spell_slots_max === "object" && !Array.isArray(player.spell_slots_max))
    ? player.spell_slots_max as Record<string, number>
    : {}
  const hasSpellSlots = Object.keys(spellSlotsMaxObj).length > 0
  const spellSlotsStr = hasSpellSlots
    ? Object.entries(spellSlotsMaxObj)
        .map(([lvl, max]) => `L${lvl}: ${spellSlotsObj[lvl] ?? 0}/${max}`)
        .join(", ")
    : "none"

  const activeMeta = characterMetaFromConditions(Array.isArray(player.conditions) ? player.conditions : [])
  const loveInterest: LoveInterestPreference = activeMeta?.loveInterest ?? "anyone"
  const heroNameForMemory = sanitizeField(player.character_name) || "Hero"
  const seedBase = memorySeedFromMeta(activeMetaForPrompt, {
    pronouns: activeMeta?.pronouns ?? "she/her",
    loveInterest,
  })
  const heroFields = heroMemoryFields(heroNameForMemory, activeMetaForPrompt, player.character_race)
  const memoryFallback = createEmptyStoryMemory({
    ...seedBase,
    ...(heroFields.lookVibe ? { lookVibe: heroFields.lookVibe } : {}),
    ...(heroFields.pacingNote ? { pacingNote: heroFields.pacingNote } : {}),
  })
  const storyMemory: StoryMemory = storyMemoryFromDb(session?.story_memory, memoryFallback)
  if (!session?.story_memory) {
    void db.update(gameSessions)
      .set({ story_memory: storyMemory as unknown as Record<string, unknown>, updated_at: new Date() })
      .where(eq(gameSessions.id, session_id))
  }

  const identityLine = activeMeta
    ? formatCharacterIdentityForPrompt(sanitizeField(player.character_name) || "Unnamed", activeMeta, activeMeta.archetypeTitle)
    : `${sanitizeField(player.character_name) || "Unnamed"} (Level ${player.level} ${player.character_race} ${player.character_class})`

  const classFeatures = getClassFeaturesSummary(player.character_class || "Fighter", player.level)
  const isOpeningBeat = action.startsWith("BEGIN THE ADVENTURE")
  const checked = !isOpeningBeat && session?.max_players === 1 ? readTide(storyMemory.tideglass) : undefined
  const harbor = checked && !isTideComplete(checked) ? tideView(checked) : undefined
  const firstPage = harbor?.step === 0 ? arrivalAt(player.location) : undefined
  const page = firstPage ?? (harbor && player.location === harbor.place ? harbor : undefined)
  const starting = !recentEvents.some(event => event.event_type === "narration")
  const arrival = starting && firstPage
  const stage = page && starting
    ? `\nThe player has already read this scene: ${page.scene} ${page.dialogue}
Continue with the direct consequence of the player's words or action. Use only the people and objects here unless the player seeks someone or travels. Answer simple questions plainly. No new named characters, unrelated mysteries or quest introductions. Keep the three suggestions specific to what just happened.`
    : ""
  // The solo template also seeds a future court scene. It must not
  // introduce its cast, quest or location as facts about the first page.
  // Project only for this model call. The campaign itself stays intact.
  const promptMemory: StoryMemory = arrival ? {
    ...storyMemory,
    scene: { ...storyMemory.scene, where: placeLabel(arrival.location), present: [arrival.companion], timeOfDay: "dusk" },
    places: [placeLabel(arrival.location)],
    companions: storyMemory.companions.filter(c => c.name === arrival.companion),
    npcs: storyMemory.npcs.filter(n => n.name === arrival.companion),
    quests: storyMemory.quests.filter(q => q.id !== "quest_sunken-court"),
    threads: storyMemory.threads.filter(t => t.id !== "scenario_sunken-court"),
    hook: undefined,
    tideglass: undefined,
  } : savedScene(storyMemory, player.location, session?.max_players)
  const courtContext = !isOpeningBeat && session?.max_players === 1 && storyMemory.tideglass && storyMemory.courtRecord
    ? courtGuidance(savedPostscript(storyMemory.tideglass, storyMemory.courtRecord), action)
    : ""
  const systemPrompt = buildDmSystemPrompt({
    mature: nsfwMode,
    romanceHeat: narration.romanceHeat,
    regionReq: narration.regionReq,
    beatCounts: narration.beatCounts,
    heroGender: activeMeta?.gender,
    heroPronouns: activeMeta?.pronouns ?? storyMemory.player.pronouns,
    heroSheet: {
      name: heroNameForMemory,
      hp: player.hit_points,
      maxHp: player.max_hit_points,
      ac: player.armor_class,
      spellSlotsLine: spellSlotsStr,
    },
    loveInterest,
    memory: promptMemory,
    storySummary,
    memoryBudget: storyMemoryChars,
    partyInfo,
    sessionName: sanitizeField(session?.name) || "Adventure",
    location: placeLabel(sanitizeField(player.location) || "Rivervale"),
    identityLine: `${identityLine} | HP ${player.hit_points}/${player.max_hit_points} AC ${player.armor_class} | Spell slots: ${spellSlotsStr}`,
    companionCue: arrival ? `${arrival.companion}, the only person speaking to the hero in the opening.` : companionCueFromMeta(activeMetaForPrompt),
    craft: nsfwMode ? (storyMemory.player.craft ?? DEFAULT_MATURE_CRAFT) : undefined,
    mechanics: {
      skillBlock,
      classFeatures,
      profBonus,
      strMod,
      dexMod,
      playerDying: player.is_dying,
    },
    exploreVolatile,
    extraGuidance: `${romanceGuidance}\n${storyBgGuidance}\n${storyHeartGuidance}${courtContext}${stage}${travelGuidance(action)}${isOpeningBeat ? `\n${((): string => {
      const heroOpening = activeMetaForPrompt?.hero
        ? "The hero card under STORY MEMORY is the only description of this hero. Let the kit and the fear change the first sentence. Do not recite the card.\n"
        : ""
      const openingScenario = starterScenarioById(sanitizeStarterScenarioId(storyMemory.starterScenarioId))
      const openingWorld = openingScenario ? undefined : parseCustomWorld(storyMemory.customWorld)
      const openingBody = openingScenario
        ? openingScenario.openingGuidance
        : openingWorld
          ? customWorldOpeningGuidance(openingWorld)
          : OPENING_DM_WORD_CAP
      return heroOpening + openingBody
    })()}` : ""}`,
  })
  const isTrustedDiceResult = action.startsWith("[DICE ROLL RESULT]")
  const chatHistory = buildDmChatHistory(recentEvents, action, isOpeningBeat ? 0 : 8)
  const approachHint = sanitizeApproach(approach)
  const approachToneLine = approachPromptLine(approachHint)
  const userMessage = buildCurrentUserMessage({
    identityLine,
    action,
    isDiceResult: isTrustedDiceResult,
    playerDying: player.is_dying,
    approachLabel:
      !isTrustedDiceResult && !player.is_dying && approachToneLine
        ? approachLabel(approachHint)
        : undefined,
  })

  // PG-13 stays on xAI until credits run out. A credit failure before the
  // first token switches this same request onto OpenRouter.
  await loadXaiFailover()
  const world = !!storyMemory.tideglass && session?.max_players === 1
  let route: NarrationRoute = resolveNarrationRoute(nsfwMode, { world, preferFast: isOpeningBeat && !nsfwMode })
  let usedMatureFallback = false
  let triedMatureXai = false

  // Transient API retries (rate limits) are separate from one quality retry
  // for truncated or interrupted narration streams.
  const maxAttempts = world ? 2 : 3
  qualityLoop: for (let qualityAttempt = 1; qualityAttempt <= 2; qualityAttempt++) {
    if (qualityAttempt > 1) onStreamReset?.()
    let streamedToClient = false
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = streamText({
          model: route.model,
          system: systemPrompt,
          messages: [...chatHistory, { role: "user", content: userMessage }],
          maxOutputTokens: isOpeningBeat ? 320 : 360,
          ...(world ? { maxRetries: 0 } : {}),
          temperature: isTrustedDiceResult ? 0.45 : 0.7,
          abortSignal: AbortSignal.timeout(isOpeningBeat ? 18_000 : 22_000),
          providerOptions: narrationProviderOptions(
            route,
            route.provider === "xai" ? textProviderOptions(route.modelName) : undefined,
          ),
        })
        let streamed = ""
        const ttftStart = Date.now()
        let loggedTtft = false
        for await (const delta of result.textStream) {
          if (!loggedTtft) {
            loggedTtft = true
            logDmTtft({
              sessionId: session_id,
              phase: isOpeningBeat ? "opening" : "turn",
              provider: route.provider,
              model: route.modelName,
              ttftMs: Date.now() - ttftStart,
            })
          }
          streamed += delta
        }
        const completed = assertDmCompletion((await result.text) || streamed)
        const finishReason = await result.finishReason
        if (isTruncatedDmCompletion(completed, finishReason)) {
          logger.warn("dm_truncated_completion", {
            sessionId: session_id,
            qualityAttempt,
            finishReason,
          })
          if (qualityAttempt < 2) continue qualityLoop
          throw new Error("DM_UNAVAILABLE")
        }
        const usage = await result.usage
        const text = releaseNarration(
          completed,
          action,
          narration,
          onDelta &&
            ((shown) => {
              streamedToClient = true
              onDelta(shown)
            }),
        )
        return {
          text,
          modelName: route.modelName,
          provider: route.provider,
          promptTokens: usage?.inputTokens,
          completionTokens: usage?.outputTokens,
          cachedTokens: cachedTokensFromUsage(usage),
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (msg === AI_NOT_CONFIGURED) throw err
        if (streamedToClient) {
          logger.error("dm_stream_interrupted", { sessionId: session_id, err: msg.slice(0, 140) })
          if (qualityAttempt < 2) continue qualityLoop
          throw new Error("DM_UNAVAILABLE")
        }
        if (route.provider === "xai" && isXaiCreditFailure(err)) {
          await markXaiCreditsExhausted()
          const next = resolveNarrationRoute(nsfwMode)
          if (next.provider !== "xai") {
            route = next
            logger.warn("dm_xai_failover", { sessionId: session_id, model: route.modelName })
            attempt -= 1
            continue
          }
        }
        if (route.provider === "openrouter" && !usedMatureFallback && nsfwMode) {
          usedMatureFallback = true
          route = resolveMatureFallbackRoute(world)
          logger.warn("dm_mature_fallback", {
            sessionId: session_id,
            model: route.modelName,
            err: msg.slice(0, 140),
            reason: msg === DM_EMPTY_COMPLETION ? "empty_completion" : "error",
          })
          continue
        }
        if (!world && nsfwMode && route.provider !== "xai" && !triedMatureXai && hasXAI() && !shouldSkipXai()) {
          triedMatureXai = true
          route = resolveMatureXaiRoute()
          logger.warn("dm_mature_xai_fallback", {
            sessionId: session_id,
            model: route.modelName,
            err: msg.slice(0, 140),
            reason: msg === DM_EMPTY_COMPLETION ? "empty_completion" : "error",
          })
          continue
        }
        const transient = /rate.?limit|free tier|429|overloaded|temporarily|503|ECONNRESET|fetch failed/i.test(msg)
        if (transient && attempt < maxAttempts) {
          logger.warn("dm_retry", { sessionId: session_id, attempt, err: msg.slice(0, 140) })
          await new Promise((r) => setTimeout(r, 1500 * attempt + Math.random() * 500))
          continue
        }
        if (qualityAttempt < 2 && msg === DM_EMPTY_COMPLETION) {
          continue qualityLoop
        }
        logger.error("dm_unavailable", { sessionId: session_id, err: msg })
        throw new Error("DM_UNAVAILABLE")
      }
    }
  }
  throw new Error("DM_UNAVAILABLE")
}

/**
 * Rolling summary maintenance: once enough new events accumulate beyond what
 * the summary covers, fold them in with the cheap utility model. Failures are
 * logged and skipped — the next turn retries naturally.
 */
const SUMMARY_BATCH = 20

async function maybeUpdateStorySummary(session_id: string): Promise<void> {
  try {
    const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
    if (!session) return
    const [{ total }] = await db
      .select({ total: sqlOp<number>`count(*)::int` })
      .from(gameEvents)
      .where(eq(gameEvents.session_id, session_id))
    if (total - session.summary_events_count < SUMMARY_BATCH) return

    // Events not yet folded in (oldest first), bounded.
    const unfolded = await db.select().from(gameEvents)
      .where(eq(gameEvents.session_id, session_id))
      .orderBy(gameEvents.created_at)
      .offset(session.summary_events_count)
      .limit(SUMMARY_BATCH * 2)

    const chunk = unfolded
      .filter((e) => e.event_type !== "moderation_report")
      .map((e) => `[${e.event_type}]: ${e.message.slice(0, 600)}`)
      .join("\n")
      .slice(0, 12000)

    await loadXaiFailover()
    const boundedWorld = session.max_players === 1 && !!session.story_memory?.tideglass
    let utility = resolveUtilityRoute(boundedWorld)
    let text: string
    try {
      text = (
        await generateText({
          model: utility.model,
          system:
            `You maintain a running summary of a D&D campaign. Merge the existing summary with the new events into a single dense summary under 350 words. Keep: active quests, named NPCs and their dispositions, key items, locations visited, unresolved threads, party status. Drop: dice mechanics, small talk. ${FICTION_ABSOLUTE_LIMITS}`,
          prompt: `EXISTING SUMMARY:\n${session.story_summary ?? "(none)"}\n\nNEW EVENTS:\n${chunk}`,
          maxOutputTokens: 500,
          ...(boundedWorld ? { maxRetries: 0 } : {}),
          abortSignal: AbortSignal.timeout(20000),
          providerOptions: utility.provider === "xai" ? textProviderOptions(utility.modelName) : undefined,
        })
      ).text
    } catch (err) {
      if (utility.provider !== "xai" || !isXaiCreditFailure(err)) throw err
      await markXaiCreditsExhausted()
      utility = resolveUtilityRoute()
      text = (
        await generateText({
          model: utility.model,
          system:
            `You maintain a running summary of a D&D campaign. Merge the existing summary with the new events into a single dense summary under 350 words. Keep: active quests, named NPCs and their dispositions, key items, locations visited, unresolved threads, party status. Drop: dice mechanics, small talk. ${FICTION_ABSOLUTE_LIMITS}`,
          prompt: `EXISTING SUMMARY:\n${session.story_summary ?? "(none)"}\n\nNEW EVENTS:\n${chunk}`,
          maxOutputTokens: 500,
          abortSignal: AbortSignal.timeout(20000),
        })
      ).text
    }

    await db.update(gameSessions)
      .set({
        story_summary: text.slice(0, 4000),
        summary_events_count: session.summary_events_count + unfolded.length,
      })
      .where(eq(gameSessions.id, session_id))
  } catch (err) {
    logger.warn("story_summary_update_failed", { sessionId: session_id, err: String(err) })
  }
}

export async function sendPlayerAction(
  session_id: string,
  action: string,
  nsfwMode = false,
  opts?: {
    onDelta?: (text: string) => void
    onNarrationReady?: () => void
    onStreamReset?: () => void
    approach?: string
    actionId?: string
    exploreTurn?: ExploreActionRequest
  },
): Promise<void> {
  // Server-authoritative dice: clients may NOT submit roll results. Rolls are
  // resolved via resolvePendingRoll(), which rolls server-side (crypto RNG)
  // and constructs the trusted result message itself.
  if (/\[DICE ROLL RESULT\]/i.test(action)) {
    throw new Error("INVALID_ACTION")
  }
  // Injection hardening: strip mechanical-tag and roll-protocol fragments
  // from the free-text action before it reaches the DM prompt.
  await processPlayerAction(session_id, sanitizePlayerAction(action), nsfwMode, {
    onDelta: opts?.onDelta,
    onNarrationReady: opts?.onNarrationReady,
    onStreamReset: opts?.onStreamReset,
    approach: opts?.approach,
    actionId: opts?.actionId,
    exploreTurn: opts?.exploreTurn,
  })
}

interface ProcessActionOpts {
  /** Set only by resolvePendingRoll: the action is a server-built roll result. */
  trustedDiceResult?: boolean
  claim?: RollClaim
  /** Death-save state already applied server-side — ignore DM DEATH_SAVE tags. */
  suppressDeathSaveTags?: boolean
  /** Called with each visible narration chunk as the model produces it. */
  onDelta?: (text: string) => void
  /** Called once the narration row is saved, before slower follow-up work. */
  onNarrationReady?: () => void
  onStreamReset?: () => void
  approach?: string
  actionId?: string
  diceOutcome?: { purpose?: string; total: number; dc?: number; success?: boolean }
  exploreTurn?: ExploreActionRequest
  exploreVolatile?: string
}

type DoorTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function crossHarborDoor(sessionId: string, playerId: string, userId: string, action: string, door?: ResolvedExploreArrival) {
  return db.transaction(async (tx: DoorTransaction) => {
    const [session] = await tx.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
    if (!session || session.status !== "playing" || (session.max_players ?? 1) !== 1) return false
    const [player] = await tx.select().from(players)
      .where(and(eq(players.id, playerId), eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .for("update")
    if (!player || activeEncounter(session.story_memory)) throw new Error("TRAVEL_NOT_READY")
    const plain = door
      ? plainDoorJourney(
          (session.story_memory ?? {}) as Record<string, unknown>,
          door,
          player.location ?? "",
        )
      : undefined
    if (plain && !plain.ok) throw new Error("EXPLORE_REFUSED:" + plain.reason)
    const journey = door
      ? (plain?.ok ? { to: plain.to, narration: plain.narration } : undefined)
      : harborDoorJourney(action, player.location ?? "")
    if (!journey) throw new Error("TRAVEL_NOT_READY")
    const recent = await tx.select().from(gameEvents)
      .where(eq(gameEvents.session_id, sessionId))
      .orderBy(desc(gameEvents.created_at), desc(gameEvents.id)).limit(24)
    const latest = recent[0]
    const chronological = [...recent].reverse()
    const conditions = Array.isArray(player.conditions) ? player.conditions : []
    const meta = characterMetaFromConditions(conditions)
    const fallback = createEmptyStoryMemory({ pronouns: meta?.pronouns ?? "she/her", loveInterest: meta?.loveInterest ?? "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const scene = worldView(chronological as unknown as GameEvent[], player.location ?? "", memory, playerId)
    if (player.is_dying || player.hit_points <= 0 || isPlayerMuted(conditions) ||
        scene.foes.some(foe => foe.current_hp > 0) || rollTurn(chronological)) {
      throw new Error("TRAVEL_NOT_READY")
    }
    const now = new Date()
    const latestDecision = recent.find(row => row.event_type === "player_action" || row.event_type === "narration")
    const captureAt = memory.lastTurn ? Date.parse(memory.lastTurn.capturedAt) : 0
    const latestDecisionAt = latestDecision?.created_at.getTime() ?? 0
    if ((latestDecision?.event_type === "player_action" && now.getTime() - latestDecisionAt < 70_000) ||
        (captureAt > latestDecisionAt && now.getTime() - captureAt < 70_000)) {
      throw new Error("TRAVEL_NOT_READY")
    }

    const itemRows = await tx.select({ id: inventory.id }).from(inventory).where(eq(inventory.player_id, playerId))
    const before = memoryWithoutTurnSnapshot(memory)
    const sheet: PlayerSheetSnapshot = {
      hit_points: player.hit_points, max_hit_points: player.max_hit_points,
      experience_points: player.experience_points, level: player.level, gold: player.gold,
      location: player.location, spell_slots: { ...(player.spell_slots as Record<string, number> ?? {}) },
      spell_slots_max: { ...(player.spell_slots_max as Record<string, number> ?? {}) },
      conditions, is_dying: player.is_dying, death_save_successes: player.death_save_successes,
      death_save_failures: player.death_save_failures, inventoryIds: itemRows.map(item => item.id),
    }
    const drafted = nestTurnSnapshot(before, { capturedAt: now.toISOString(), priorEventId: latest?.id ?? null, memory: before, player: sheet })
    drafted.scene = { ...drafted.scene, where: journey.to, present: [] }
    drafted.places = [...drafted.places.filter(place => place !== journey.to), journey.to].slice(-36)
    let next: Record<string, unknown>
    if (door) {
      const crossed = plainDoorJourney(drafted as unknown as Record<string, unknown>, door, player.location ?? "")
      if (!crossed.ok) throw new Error("EXPLORE_REFUSED:" + crossed.reason)
      next = crossed.memory
    } else {
      next = commitHarborDoorArrivalInMemory(
        drafted as unknown as Record<string, unknown>,
        journey.to,
      )
    }
    await tx.update(players).set({ location: journey.to, updated_at: now }).where(eq(players.id, playerId))
    await tx.update(gameSessions).set({ story_memory: next, updated_at: now })
      .where(eq(gameSessions.id, sessionId))
    await tx.insert(gameEvents).values([
      { id: randomUUID(), session_id: sessionId, event_type: "player_action", message: `**${player.character_name}:** ${action}`, player_id: playerId, created_at: now },
      { id: randomUUID(), session_id: sessionId, event_type: "narration", message: encodeNarrationMessage(journey.narration, []), player_id: playerId, created_at: new Date(now.getTime() + 1) },
    ])
    return true
  })
}

/** Keep the board on the door the hero already occupies, without a DM turn. */
async function settleHarborDoorHere(sessionId: string, playerId: string, userId: string) {
  return db.transaction(async (tx: DoorTransaction) => {
    const [session] = await tx.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
    if (!session || session.status !== "playing" || (session.max_players ?? 1) !== 1) return false
    const [player] = await tx.select().from(players)
      .where(and(eq(players.id, playerId), eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .for("update")
    if (!player) throw new Error("TRAVEL_NOT_READY")
    const resolved = resolveLocationId(player.location ?? "")
    if (!resolved) return false
    const record = locationById(resolved)
    const label = placeLabel(record.stop ?? record.name)
    const conditions = Array.isArray(player.conditions) ? player.conditions : []
    const meta = characterMetaFromConditions(conditions)
    const fallback = createEmptyStoryMemory({ pronouns: meta?.pronouns ?? "she/her", loveInterest: meta?.loveInterest ?? "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const next = commitHarborDoorArrivalInMemory(
      memoryWithoutTurnSnapshot(memory) as unknown as Record<string, unknown>,
      label,
    )
    const now = new Date()
    await tx.update(players).set({ location: label, updated_at: now }).where(eq(players.id, playerId))
    await tx.update(gameSessions).set({ story_memory: next, updated_at: now })
      .where(eq(gameSessions.id, sessionId))
    return true
  })
}

async function persistOpeningCompletion(sessionId: string): Promise<void> {
  const [row] = await db
    .select({ story_memory: gameSessions.story_memory })
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1)
  if (!row) return
  const fallback = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const memory = storyMemoryFromDb(row.story_memory, fallback)
  const next = completeOpeningScene(memory)
  if (next === memory) return
  await db
    .update(gameSessions)
    .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))
}

async function commitExploreArrivalForTurn(
  sessionId: string,
  playerId: string,
  arrival: ResolvedExploreArrival,
): Promise<string | undefined> {
  const [session] = await db
    .select({ story_memory: gameSessions.story_memory })
    .from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
    .limit(1)
  if (!session) return undefined
  const before = (session.story_memory ?? {}) as Record<string, unknown>
  const next = commitResolvedExploreArrival(before, arrival)
  const label = typeof next.location === "string" ? next.location : undefined
  const beforeWorld = before.world && typeof before.world === "object" ? (before.world as Record<string, unknown>) : {}
  const nextWorld = next.world && typeof next.world === "object" ? (next.world as Record<string, unknown>) : {}
  if (beforeWorld.currentLocationId === nextWorld.currentLocationId && before.location === next.location) {
    return label
  }
  await db
    .update(gameSessions)
    .set({ story_memory: next, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))
  if (label) {
    await db.update(players).set({ location: label, updated_at: new Date() }).where(eq(players.id, playerId))
  }
  return label
}

async function processPlayerAction(
  session_id: string,
  action: string,
  // Kept so callers stay stable. Narration mode comes from the saved session,
  // not from this flag — a client cannot opt the model into mature mode.
  _nsfwMode = false,
  opts: ProcessActionOpts = {},
): Promise<void> {
  const { id: userId } = await requireSignedInAccount()

  // Task E: Input validation — trim, cap at 2000 chars, reject empty
  let dmAction = action.trim().slice(0, 2000)
  if (!dmAction) throw new Error("Action cannot be empty")
  let exploreVolatile = opts.exploreVolatile ?? ""

  // Get the player for this user in this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))

  if (!player) {
    throw new Error("You are not a player in this game session")
  }

  // Get the session to check turn order
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))

  if (!session) {
    throw new Error("Game session not found")
  }

  // Task E: Session status guard — only allow actions while actively playing
  if (session.status !== "playing") {
    throw new Error(`Game session is not active (status: ${session.status}). Only active sessions accept player actions.`)
  }

  if (activeEncounter(session.story_memory)) throw new Error("COMBAT_ACTIVE")

  const partyGate = parsePartyGate(
    session.story_memory && typeof session.story_memory === "object"
      ? (session.story_memory as { partyGate?: unknown }).partyGate
      : null,
  )
  if (isKicked(partyGate, userId)) {
    throw new Error("PARTY_KICKED")
  }

  const isDiceResult = opts.trustedDiceResult === true

  if (!isDiceResult && opts.actionId) {
    const latestEventType = await latestPlayEventType(session_id)
    if (clientActionAlreadyResolved({
      actionId: opts.actionId,
      lastClientActionId: readLastClientActionId(session.story_memory),
      latestEventType,
    })) {
      opts.onNarrationReady?.()
      return
    }
  }

  // A Harbor save that already showed the ferry opening may still lack the flag
  // if the board never streamed narration. Write it before the turn settles.
  if (!isDiceResult) {
    await persistOpeningCompletion(session_id)
    const [opened] = await db
      .select({ story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.id, session_id))
      .limit(1)
    if (opened) session.story_memory = opened.story_memory
  }

  // Multiplayer turn queue: in sessions with more than one seat, only the
  // current-turn player may act. The first actor claims the turn; it advances
  // after a completed DM exchange (not while a roll is pending).
  if ((session.max_players ?? 1) > 1) {
    if (session.current_turn_player_id && session.current_turn_player_id !== player.id) {
      throw new Error("NOT_YOUR_TURN")
    }
    if (!session.current_turn_player_id) {
      // Atomic claim: only one concurrent first-actor can win the conditional
      // update. If we claimed nothing, another player grabbed the turn first —
      // re-read and reject unless it somehow resolved to us.
      const claimed = await db.update(gameSessions)
        .set({ current_turn_player_id: player.id, updated_at: new Date() })
        .where(and(eq(gameSessions.id, session_id), sqlOp`current_turn_player_id IS NULL`))
        .returning({ turn: gameSessions.current_turn_player_id })
      if (claimed.length === 0) {
        const [fresh] = await db.select({ turn: gameSessions.current_turn_player_id })
          .from(gameSessions).where(eq(gameSessions.id, session_id))
        if (fresh?.turn && fresh.turn !== player.id) {
          throw new Error("NOT_YOUR_TURN")
        }
      }
    }
  }

  if (!isDiceResult && isPlayerMuted(player.conditions)) {
    throw new Error("PARTY_MUTED")
  }

  const seatUserIds = await db
    .select({ user_id: players.user_id })
    .from(players)
    .where(eq(players.session_id, session_id))
  const actorAdult = await isAdultAccount()
  const everySeatAdult = (
    await Promise.all(
      seatUserIds.map((seat) => (seat.user_id ? isAdultUserId(seat.user_id) : Promise.resolve(false))),
    )
  ).every(Boolean)

  if (session.content_mode === "mature" && !actorAdult && !isDiceResult) {
    throw new Error("PARTY_AGE_REQUIRED")
  }

  const playerMetaForMode = characterMetaFromConditions(
    Array.isArray(player.conditions) ? player.conditions : [],
  )
  const memoryForMode = storyMemoryFromDb(
    session.story_memory,
    createEmptyStoryMemory({
      pronouns: playerMetaForMode?.pronouns ?? "she/her",
      loveInterest: playerMetaForMode?.loveInterest ?? "anyone",
    }),
  )
  const narrationContent = await prepareNarrationContentForSession({
    userId,
    sessionId: session_id,
    sessionContentMode: session.content_mode,
    actorAdult,
    everySeatAdult,
    storyMemory: memoryForMode,
  })
  const effectiveNsfw = narrationContent.contentMode === "mature"

  let pendingArrival: ResolvedExploreArrival | undefined
  // Map travel prefills "I set out for <place>." and the player sends it as text.
  // Treat that sentence as map travel so a locked road is refused before the turn.
  if (!opts.exploreTurn && !isDiceResult && (session.max_players ?? 1) === 1) {
    const typedDest = typedMapTravelDestination(dmAction)
    const destId = typedDest ? resolveLocationId(typedDest) : undefined
    if (destId) {
      const memory = (session.story_memory ?? {}) as Record<string, unknown>
      const world = memory.world && typeof memory.world === "object" ? memory.world as Record<string, unknown> : {}
      const fromRaw =
        (typeof world.currentLocationId === "string" && world.currentLocationId) ||
        (typeof memory.location === "string" && memory.location) ||
        player.location ||
        ""
      const fromId = resolveLocationId(fromRaw) ?? fromRaw
      if (fromId) {
        opts = {
          ...opts,
          exploreTurn: {
            action: {
              id: "typed-map-" + destId,
              sessionId: session_id,
              source: "map",
              verb: "travel",
              target: { kind: "location", id: destId },
              clientTurn: 0,
            },
            locationId: fromId,
          },
        }
      }
    }
  }
  if (opts.exploreTurn && !isDiceResult) {
    const parsed = exploreActionRequestSchema.safeParse(opts.exploreTurn)
    if (!parsed.success) throw new Error("EXPLORE_REFUSED")
    const rawScene = getExploreSceneByLocationId(parsed.data.locationId)
    if (!rawScene) throw new Error("EXPLORE_REFUSED")
    const scene = sceneForRenderer(rawScene)
    const validation = validateExplorePlayerAction(parsed.data, scene, {
      memory: (session.story_memory ?? {}) as Record<string, unknown>,
      allowMature: effectiveNsfw,
    })
    if (!validation.ok) throw new Error("EXPLORE_REFUSED:" + validation.reason)
    pendingArrival = pendingArrivalFromExploreRequest(parsed.data, scene)
    dmAction = buildExploreCanonicalSentence(scene, parsed.data.action, validation.hotspot)
    exploreVolatile = buildExplorePromptBlock({
      scene,
      action: parsed.data.action,
      hotspot: validation.hotspot,
      avatar: parsed.data.exploreState?.pos?.[parsed.data.locationId],
    })
    const greeting = authoredGreetingPrompt(parsed.data, validation.hotspot)
    if (greeting) exploreVolatile += "\n" + greeting
    if (parsed.data.exploreState) {
      const merged = mergeExploreIntoStoryMemory(
        (session.story_memory ?? {}) as Record<string, unknown>,
        {
          pos: parsed.data.exploreState.pos,
          takenLoot: parsed.data.exploreState.takenLoot,
          shops: parsed.data.exploreState.shops as Record<string, unknown> | undefined,
        },
      )
      const [patched] = await db
        .update(gameSessions)
        .set({ story_memory: merged, updated_at: new Date() })
        .where(and(eq(gameSessions.id, session_id), unchangedCombat(session.story_memory)))
        .returning({ id: gameSessions.id })
      if (!patched) throw new Error("TURN_UNCONFIRMED")
      session.story_memory = merged
    }
  }

  // Reject disallowed fiction before quota, audit, or the model call.
  if (!isDiceResult && fictionLimitViolation(dmAction)) {
    await addGameEvent(session_id, "player_action", `**${player.character_name}:** ${dmAction}`, player.id)
    await addGameEvent(session_id, "narration", FICTION_SKIP_NARRATION, player.id)
    await rememberClientActionId(session_id, opts.actionId)
    revalidatePath(`/game/${session_id}`, "page")
    return
  }

  if (!isDiceResult && (session.max_players ?? 1) === 1 && harborDoorJourney(dmAction, player.location ?? "")) {
    const doorRate = await checkRateLimit(`harbor-door:${userId}`, { limit: 24, windowSeconds: 60 })
    if (!doorRate.allowed) throw new Error("RATE_LIMITED")
    if (await crossHarborDoor(session_id, player.id, userId, dmAction)) {
      await rememberClientActionId(session_id, opts.actionId)
      revalidatePath(`/game/${session_id}`)
      opts.onNarrationReady?.()
      return
    }
  }

  // Every plain solo door crossing uses the same free, authored move as the tavern.
  if (!isDiceResult && (session.max_players ?? 1) === 1 && pendingArrival?.verb === "go_through") {
    const doorRate = await checkRateLimit("harbor-door:" + userId, { limit: 24, windowSeconds: 60 })
    if (!doorRate.allowed) throw new Error("RATE_LIMITED")
    if (await crossHarborDoor(session_id, player.id, userId, dmAction, pendingArrival)) {
      await rememberClientActionId(session_id, opts.actionId)
      revalidatePath("/game/" + session_id, "page")
      opts.onNarrationReady?.()
      return
    }
    throw new Error("TRAVEL_NOT_READY")
  }

  if (!isDiceResult && (session.max_players ?? 1) === 1 && harborDoorAlreadyHere(dmAction, player.location ?? "")) {
    if (await settleHarborDoorHere(session_id, player.id, userId)) {
      revalidatePath(`/game/${session_id}`)
      opts.onNarrationReady?.()
      return
    }
  }

  const tide = session.max_players === 1 && session.story_memory?.starterScenarioId === "sunken-court"
    ? readTide(session.story_memory.tideglass) : undefined
  const atCourt = !!tide && isTideComplete(tide)
  if (atCourt && !isDiceResult && !readCourtRecord(session.story_memory?.courtRecord, tide)) {
    await restoreCourtRecord(session_id)
  }

  // Subscription quota: each DM turn consumes one AI turn for the acting user.
  // Dice-result follow-ups ride on the original action's turn. Guests fail
  // open on metering errors (gameplay > 25 free turns); accounts fail closed.
  const seatCountRows = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.session_id, session_id))
  const billedUserId = billableUserId({
    actorUserId: userId,
    ownerUserId: session.owner_user_id,
    seatedPlayers: seatCountRows.length,
  })
  const [billedUser] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, billedUserId))
  const quota = await checkAiQuota(billedUserId, {
    failOpen: isAnonymousEmail(billedUser?.email),
  })

  // Per-minute abuse guard (covers the server action and both /api/dm routes,
  // which all funnel through here). Generous: a human turn takes >3s anyway.
  const dmRateLimit = tierLimits(quota.tier).priorityDm ? 28 : 20
  const rate = await checkRateLimit(`dm:${userId}`, { limit: dmRateLimit, windowSeconds: 60 })
  if (!rate.allowed) {
    throw new Error("RATE_LIMITED")
  }
  if (!isDiceResult && !quota.allowed) {
    throw new Error("AI_QUOTA_EXCEEDED")
  }
  const creditSpentThisTurn =
    !isDiceResult && quota.creditSpend > 0
      ? await spendCredits(billedUserId, quota.creditSpend).then((paid) => {
          if (!paid) throw new Error("AI_QUOTA_EXCEEDED")
          return quota.creditSpend
        })
      : 0

  if (!isDiceResult) {
    const breaker = await evaluateSpendBreaker({ tier: quota.tier, inFlightFollowUp: false })
    if (!breaker.allowed && breaker.code) throw new Error(breaker.code)
  }

  const staked = !isDiceResult && /^\s*(risk|heart|wit)\s*:/i.test(dmAction) ? parseStakedChoice(dmAction, 0) : null
  const choice =
    staked?.text && staked.stake != null ? { stake: staked.stake, text: staked.text } : undefined
  const actionForDm = choice?.text ?? dmAction
  if (pendingArrival && !isDiceResult) {
    const arrived = await commitExploreArrivalForTurn(session_id, player.id, pendingArrival)
    if (arrived) player.location = arrived
    const [moved] = await db
      .select({ story_memory: gameSessions.story_memory })
      .from(gameSessions)
      .where(eq(gameSessions.id, session_id))
      .limit(1)
    if (moved) session.story_memory = moved.story_memory
  }
  const turnStamp = isDiceResult ? undefined : await captureTurnSnapshot(session_id, player.id, choice, tide)

  // Record the action in audit log (token usage + actual model filled in
  // after the call returns). A dice-result follow-up rides on the original
  // action's turn for QUOTA purposes, so it is logged as 'turn_followup' —
  // checkAiQuota counts only kind='turn', avoiding a double charge — while
  // still capturing token telemetry/cost for the follow-up call.
  const auditKind = isDiceResult ? "turn_followup" : "turn"
  const auditId = await recordAiCall({
    userId: billedUserId,
    kind: auditKind,
    sessionId: session_id,
    playerId: player.id,
    actionHash: createHash("sha256").update(actionForDm).digest("hex"),
    contentMode: effectiveNsfw ? "mature" : "standard",
    modelName: getTextModelId(),
    provider: "unknown",
    callType: "dm_turn",
  })

  if (!isDiceResult) {
    // A retry of a turn that failed earlier replaces the failed attempt.
    await clearFailedAttemptForRetry(session_id, player.id)
    await addGameEvent(session_id, "player_action", `**${player.character_name}:** ${actionForDm}`, player.id)
  }

  let dmResult: DMCallResult
  try {
    dmResult = await callDungeonMasterAI(
      session_id,
      player.id,
      actionForDm,
      narrationContent,
      quota.tier,
      opts.onDelta,
      isDiceResult ? undefined : opts.approach,
      exploreVolatile || undefined,
      opts.onStreamReset,
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const unconfigured = message === AI_NOT_CONFIGURED
    if (auditId) {
      await updateAiCallCost(auditId, {
        kind: auditKind,
        status: "error",
        estimatedCostMicrocents: 0,
      })
    }
    logger.error("send_player_action_dm_unavailable", {
      sessionId: session_id,
      playerId: player.id,
      err: message,
    })
    if (!isDiceResult) {
      const voided = await voidFailedDmTurn({
        sessionId: session_id,
        playerId: player.id,
        turnStamp,
        auditId,
        creditRefund: creditSpentThisTurn,
        billedUserId,
      })
      // A failed DM turn is never written to the story log. The stream sends an
      // error code and the client shows a transient retry notice instead.
      if (!voided) {
        await discardUnansweredPlayerAction(session_id, player.id)
      }
    }
    logger.warn("dm_turn_failed_not_logged", {
      sessionId: session_id,
      unconfigured,
      diceFollowUp: isDiceResult,
    })
    revalidatePath(`/game/${session_id}`, "page")
    throw new Error(unconfigured ? AI_NOT_CONFIGURED : "DM_UNAVAILABLE")
  }

  let rawNarration = dmResult.text

  if (narrationContent.heatNotice && !isDiceResult) {
    await addGameEvent(session_id, "system", narrationContent.heatNotice, player.id)
  }

  if (!isDiceResult) {
    await getMatureTurnMeter().recordTurn({
      explicit: narrationContent.romanceHeat === "explicit",
    })
  }

  if (auditId) {
    await updateAiCallCost(auditId, {
      kind: auditKind,
      modelName: dmResult.modelName,
      provider: dmResult.provider,
      promptTokens: dmResult.promptTokens ?? null,
      completionTokens: dmResult.completionTokens ?? null,
      status: "ok",
      callType: "dm_turn",
      estimatedCostMicrocents: estimateAiCallCostMicrocents({
        model: dmResult.modelName,
        callType: "dm_turn",
        inputTokens: dmResult.promptTokens,
        outputTokens: dmResult.completionTokens,
      }),
    })
  }

  // Parse structured tags before persisting anything
  // A model can echo the just-completed check verbatim. Never save that
  // echo as another required roll or count an empty reply as a resolution.
  let acceptedDiceNarration = false
  if (opts.claim && !opts.suppressDeathSaveTags) {
    rawNarration = rawNarration.split("\n").filter(line => {
      const echo = parseRollRequest(line)
      return !echo || !action.startsWith(`[DICE ROLL RESULT] ${echo.purpose}:`)
    }).join("\n")
    const accepted = acceptDiceFollowUp(rawNarration, action)
    if (accepted) {
      rawNarration = accepted.raw
      acceptedDiceNarration = true
    }
  }
  let recovered = recoverDmOutput(rawNarration)
  let parsed = recovered.parsed
  const moveTags = parseMoveTags(rawNarration)
  let narrationRejected =
    !rawNarration.trim() ||
    recovered.narration === "The scene holds." ||
    (!acceptedDiceNarration && isTruncatedDmCompletion(rawNarration)) ||
    (parsed.diceRollRequested &&
      !opts.suppressDeathSaveTags &&
      !recovered.narration.replace(/^.*ROLL:.*$/gim, "").trim())
  if (opts.claim && narrationRejected) {
    rawNarration = fallbackDiceOutcome(opts.diceOutcome ?? {
      purpose: parseRollRequest(action)?.purpose,
      total: 0,
      success: /FAILURE/i.test(action) ? false : /SUCCESS/i.test(action) ? true : undefined,
    })
    recovered = recoverDmOutput(rawNarration)
    parsed = recovered.parsed
    narrationRejected = false
  }
  if (!opts.claim && !isDiceResult && narrationRejected) {
    if (auditId) {
      await updateAiCallCost(auditId, {
        kind: auditKind,
        status: "error",
        estimatedCostMicrocents: 0,
      })
    }
    const voided = await voidFailedDmTurn({
      sessionId: session_id,
      playerId: player.id,
      turnStamp,
      auditId,
      creditRefund: creditSpentThisTurn,
      billedUserId,
    })
    if (!voided) {
      await discardUnansweredPlayerAction(session_id, player.id)
    }
    revalidatePath(`/game/${session_id}`, "page")
    throw new Error("DM_UNAVAILABLE")
  }

  // Parser misses desync state silently — log every suspected-but-unparsed tag.
  if (parsed.unparsedTags.length > 0) {
    logger.warn("dm_unparsed_tags", {
      sessionId: session_id,
      tags: parsed.unparsedTags.join(" | ").slice(0, 400),
    })
  }

  // Store raw engine output (before tag stripping, for audit)
  await db.insert(gameEngineOutputs).values({
    session_id,
    player_id: player.id,
    content_mode: effectiveNsfw ? "mature" : "standard",
    narration: rawNarration,
    model_name: dmResult.modelName,
  })

  const message = encodeNarrationMessage(recovered.narration, recovered.choices)
  const tagged = catalogIdsFromItemTags(rawNarration)
  const arrival = resolveMapArrival(actionForDm, recovered.narration, parsed.newLocation, !!parsed.diceRollRequested)
  const saveArrival = async (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => {
    if (arrival) await tx.update(players).set({ location: arrival, updated_at: new Date() })
      .where(eq(players.id, player.id))
  }
  if (opts.claim) {
    const claim = opts.claim
    await db.transaction(async tx => {
      const { turn } = await lockedCheck(tx, session_id)
      if (!claimMatches(turn, claim)) throw new Error("ROLL_ALREADY_RESOLVED")
      await saveArrival(tx)
      await tx.insert(gameEvents).values({
        id: randomUUID(), session_id, event_type: "narration", message, player_id: player.id,
      })
    })
    revalidatePath(`/game/${session_id}`)
  } else if (turnStamp && (tagged.length || tide)) {
    // Confirm the court decision and any explicit catalog reward in the
    // same transaction as narration, independently of slow memory updates.
    await db.transaction(async (tx) => {
      const [current] = await tx.select({ story_memory: gameSessions.story_memory })
        .from(gameSessions)
        .where(and(
          eq(gameSessions.id, session_id),
          sqlOp`${gameSessions.story_memory}->'lastTurn'->>'capturedAt' = ${turnStamp}`,
        ))
        .for("update")
      if (!current) throw new Error("TURN_UNCONFIRMED")
      const currentMemory = campaignMemoryFromSession(current)
      await saveArrival(tx)
      const { tideglass, courtRecord } = currentMemory
      if (tide && JSON.stringify(tide) !== JSON.stringify(tideglass)) throw new Error("TURN_UNCONFIRMED")
      if (atCourt && (!tideglass || !courtRecord)) throw new Error("TURN_UNCONFIRMED")
      const progress = atCourt && tideglass && courtRecord
        ? advanceCourt(tideglass, courtRecord, actionForDm) : undefined
      const held = new Set(currentMemory.heldItemIds ?? [])
      const additions = tagged.filter((id) => !held.has(id))
      await insertCatalogGrants(tx, player.id, additions)
      for (const id of additions) held.add(id)
      if (additions.length || (progress && progress !== courtRecord)) {
        await tx.update(gameSessions).set({
          story_memory: {
            ...current.story_memory,
            ...(additions.length ? { heldItemIds: [...held].slice(-24) } : {}),
            ...(progress ? { courtRecord: progress } : {}),
          },
          updated_at: new Date(),
        }).where(eq(gameSessions.id, session_id))
      }
      await tx.insert(gameEvents).values({
        id: randomUUID(), session_id, event_type: "narration", message, player_id: player.id,
      })
    })
    revalidatePath(`/game/${session_id}`)
  } else if (arrival) {
    await db.transaction(async tx => {
      await saveArrival(tx)
      await tx.insert(gameEvents).values({
        id: randomUUID(), session_id, event_type: "narration", message, player_id: player.id,
      })
    })
    revalidatePath(`/game/${session_id}`)
  } else {
    await addGameEvent(session_id, "narration", message, player.id)
  }
  opts.onNarrationReady?.()

  if (!isDiceResult) {
    try {
      const { maybeGrantPlayerReferralOnFirstTurn } = await import("@/lib/growth/player-referral")
      await maybeGrantPlayerReferralOnFirstTurn(userId)
    } catch (err) {
      logger.warn("player_referral_grant_failed", { err: String(err) })
    }
  }

  // ── Apply parsed state changes ──────────────────────────────────────────
  const campaignMemory = campaignMemoryFromSession(session)
  const difficulty = parseDifficultyMode(campaignMemory.player.difficulty)
  // Keep the HP increase, damage, slot changes and events in one locked update.
  const livePlayer = parsed.xpGained > 0 || parsed.damageTaken > 0
    ? await db.transaction(async (tx) => {
        const [current] = await tx.select().from(players).where(eq(players.id, player.id)).for("update")
        if (!current) throw new Error("Player not found in this session")
        return saveProgression(tx, current, {
          xp: xpForAward(current.level, parsed.xpGained, difficulty),
          damage: scaleIncomingDamage(difficulty, parsed.damageTaken),
        })
      })
    : (await db.select().from(players).where(eq(players.id, player.id)))[0] ?? player

  // Task C: Death save resolution from DM tags. Skipped when the save was
  // already applied server-side by resolvePendingRoll (anti double-count).
  // Transaction-wrapped: the counter read+write must be atomic, and only
  // applies while the character is actually dying.
  if (parsed.deathSave && !opts.suppressDeathSaveTags) {
    const outcome = await applyDeathSave(livePlayer.id, parsed.deathSave.result, parsed.deathSave.count, {
      mode: difficulty,
      rescuesUsed: campaignMemory.player.rescuesUsed ?? 0,
    })
    if (outcome) {
      await addGameEvent(session_id, "system", outcome.message)
      if (outcome.rescuesUsed !== undefined) {
        await persistPlayerRescuesUsed(session_id, outcome.rescuesUsed)
      }
    }
  }

  // Healing — also clears dying state if applicable
  if (parsed.healed > 0) {
    const [healPlayer] = await db.select().from(players).where(eq(players.id, livePlayer.id))
    const hp = healPlayer ?? livePlayer
    const newHp = Math.min(hp.max_hit_points, hp.hit_points + parsed.healed)
    const wasDying = hp.is_dying
    await db.update(players)
      .set({
        hit_points: newHp,
        is_dying: false,
        death_save_successes: wasDying ? 0 : hp.death_save_successes,
        death_save_failures: wasDying ? 0 : hp.death_save_failures,
        updated_at: new Date(),
      })
      .where(eq(players.id, hp.id))
    if (wasDying) {
      await addGameEvent(session_id, "system", `**${hp.character_name} is healed and no longer dying!**`)
    }
  }

  // Task C: Short rest
  if (parsed.shortRest) {
    const [srPlayer] = await db.select().from(players).where(eq(players.id, livePlayer.id))
    const sp = srPlayer ?? livePlayer
    const classHitDie = CANONICAL_CLASSES[sp.character_class?.toLowerCase() ?? ""]?.hitDie ?? 10
    const healedHp = rollHitPointIncrease(sp.constitution, classHitDie)
    const newHp = Math.min(sp.max_hit_points, sp.hit_points + healedHp)

    // Warlocks restore all pact magic slots on short rest
    const isWarlock = sp.character_class?.toLowerCase() === "warlock"
    const updatedSlots = isWarlock
      ? { ...(sp.spell_slots_max as Record<string, number>) }
      : (sp.spell_slots as Record<string, number>)

    await db.update(players)
      .set({
        hit_points: newHp,
        spell_slots: updatedSlots,
        updated_at: new Date(),
      })
      .where(eq(players.id, sp.id))
    await addGameEvent(session_id, "system", `**Short rest:** ${sp.character_name} recovers ${healedHp} HP.${isWarlock ? " Warlock spell slots restored." : ""}`)
  }

  // Task C: Long rest — full HP, reset all slots, clear conditions & death saves
  if (parsed.longRest) {
    const [lrPlayer] = await db.select().from(players).where(eq(players.id, livePlayer.id))
    const lp = lrPlayer ?? livePlayer
    const maxSlots = lp.spell_slots_max as Record<string, number>
    const currentConditions: string[] = Array.isArray(lp.conditions) ? lp.conditions : []
    // Non-permanent conditions cleared on long rest (treat all tracked conditions as clearable)
    const permanentConditions: string[] = [] // extend here if permanent conditions are added
    const clearedConditions = currentConditions.filter((c) => permanentConditions.includes(c))

    await db.update(players)
      .set({
        hit_points: lp.max_hit_points,
        spell_slots: { ...maxSlots },
        conditions: clearedConditions,
        is_dying: false,
        death_save_successes: 0,
        death_save_failures: 0,
        updated_at: new Date(),
      })
      .where(eq(players.id, lp.id))
    await addGameEvent(session_id, "system", `**Long rest:** ${lp.character_name} fully recovers. HP and spell slots restored.`)
  }

  // Task C: Spell cast — validated against the class's castable spell levels,
  // then decrement that slot level (floor at 0).
  if (parsed.spellCastLevel !== undefined) {
    const [scPlayer] = await db.select().from(players).where(eq(players.id, livePlayer.id))
    const sc = scPlayer ?? livePlayer
    const maxCastable = maxCastableSpellLevel(sc.character_class ?? "", sc.level)
    if (parsed.spellCastLevel < 1 || parsed.spellCastLevel > maxCastable) {
      logger.warn("spell_cast_level_invalid", {
        playerId: sc.id,
        castLevel: parsed.spellCastLevel,
        maxCastable,
        charClass: sc.character_class,
      })
    } else {
      const slots = { ...(sc.spell_slots as Record<string, number>) }
      const slotKey = String(parsed.spellCastLevel)
      const current = typeof slots[slotKey] === "number" ? slots[slotKey] : 0
      if (current <= 0) {
        logger.warn("spell_cast_no_slot", { playerId: sc.id, castLevel: parsed.spellCastLevel })
      }
      slots[slotKey] = Math.max(0, current - 1)
      await db.update(players)
        .set({ spell_slots: slots, updated_at: new Date() })
        .where(eq(players.id, sc.id))
    }
  }

  // Task C: Conditions add/remove
  if (parsed.conditionsAdded.length > 0 || parsed.conditionsRemoved.length > 0) {
    const [condPlayer] = await db.select().from(players).where(eq(players.id, livePlayer.id))
    const cp = condPlayer ?? livePlayer
    let currentConditions: string[] = Array.isArray(cp.conditions) ? cp.conditions : []

    for (const cond of parsed.conditionsAdded) {
      if (!isPlayerFacingCondition(cond)) continue
      if (!currentConditions.includes(cond)) {
        currentConditions = [...currentConditions, cond]
      }
    }
    for (const cond of parsed.conditionsRemoved) {
      if (!isPlayerFacingCondition(cond)) continue
      currentConditions = currentConditions.filter((c) => c !== cond)
    }

    await db.update(players)
      .set({ conditions: currentConditions, updated_at: new Date() })
      .where(eq(players.id, cp.id))
  }

  // Gold (net: gained minus lost)
  const netGold = parsed.goldGained - parsed.goldLost
  if (netGold !== 0) {
    const newGold = Math.max(0, livePlayer.gold + netGold)
    await db.update(players)
      .set({ gold: newGold, updated_at: new Date() })
      .where(eq(players.id, livePlayer.id))
  }

  // Dice outcomes retain their detailed item stats and loot event.
  if (isDiceResult && parsed.itemsGained.length > 0) {
    const itemRows = parsed.itemsGained.map((item) => {
      const normalizedType = item.type.toLowerCase().trim()
      const canonical = lookupCanonicalItem(item.name)

      if (canonical) {
        // Weapon
        if (canonical.item_type === "weapon") {
          const w = canonical as import("@/lib/game/content").CanonicalWeapon
          return {
            player_id: livePlayer.id,
            item_name: w.name,
            item_type: "weapon" as const,
            description: w.description,
            quantity: 1,
            damage: w.damage,
            damage_type: w.damageType,
            armor_bonus: 0,
            is_equipped: false,
            value_gp: Math.round(w.valueGP),
            weight_lb: Math.round(w.weight),
            rarity: w.rarity,
            properties: w.properties.reduce((acc: Record<string, unknown>, p: string) => { acc[p] = true; return acc }, {}),
          }
        }
        // Armor
        if (canonical.item_type === "armor") {
          const ar = canonical as import("@/lib/game/content").CanonicalArmor
          return {
            player_id: livePlayer.id,
            item_name: ar.name,
            item_type: "armor" as const,
            description: ar.description,
            quantity: 1,
            damage: null as string | null,
            damage_type: null as string | null,
            armor_bonus: ar.armorBonus,
            is_equipped: false,
            value_gp: Math.round(ar.valueGP),
            weight_lb: Math.round(ar.weight),
            rarity: ar.rarity,
            properties: {} as Record<string, unknown>,
          }
        }
        // Potion
        if (canonical.item_type === "potion") {
          const po = canonical as import("@/lib/game/content").CanonicalPotion
          return {
            player_id: livePlayer.id,
            item_name: po.name,
            item_type: "potion" as const,
            description: po.description,
            quantity: 1,
            damage: null as string | null,
            damage_type: null as string | null,
            armor_bonus: 0,
            is_equipped: false,
            value_gp: Math.round(po.valueGP),
            weight_lb: Math.round(po.weight),
            rarity: po.rarity,
            properties: {} as Record<string, unknown>,
          }
        }
        // Misc
        const mi = canonical as import("@/lib/game/content").CanonicalMiscItem
        return {
          player_id: livePlayer.id,
          item_name: mi.name,
          item_type: "misc" as const,
          description: mi.description,
          quantity: 1,
          damage: null as string | null,
          damage_type: null as string | null,
          armor_bonus: 0,
          is_equipped: false,
          value_gp: Math.round(mi.valueGP),
          weight_lb: Math.round(mi.weight),
          rarity: mi.rarity,
          properties: {} as Record<string, unknown>,
        }
      }

      const library = ITEM_BY_NAME[item.name.trim().toLowerCase()]
      if (!library) {
        logger.warn("item_not_in_catalog", { itemName: item.name, type: normalizedType })
        return null
      }
      return {
        player_id: livePlayer.id,
        item_name: library.name,
        item_type: library.itemType,
        description: library.sensory,
        quantity: 1,
        damage: null as string | null,
        damage_type: null as string | null,
        armor_bonus: 0,
        is_equipped: false,
        value_gp: 0,
        weight_lb: 0,
        rarity: "common" as const,
        properties: {} as Record<string, unknown>,
      }
    }).filter((row): row is NonNullable<typeof row> => row !== null)

    if (itemRows.length > 0) {
      await db.insert(inventory).values(itemRows)

      const rarityRank: Record<string, number> = {
        common: 0,
        uncommon: 1,
        rare: 2,
        very_rare: 3,
        legendary: 4,
      }
      let bestRarity = "common"
      for (const row of itemRows) {
        const r = (row.rarity ?? "common") as string
        if ((rarityRank[r] ?? 0) > (rarityRank[bestRarity] ?? 0)) bestRarity = r
      }
      const itemNames = itemRows.map((i) => i.item_name).join(", ")
      const lootMessage = `${bestRarity.replace("_", " ")} ${itemNames}`
      await addGameEvent(session_id, "loot", lootMessage, livePlayer.id)
      if (tagged.length > 0) {
        await db.transaction(async (tx) => {
          const [current] = await tx.select({ story_memory: gameSessions.story_memory })
            .from(gameSessions).where(eq(gameSessions.id, session_id)).for("update")
          if (!current) return
          const memory = campaignMemoryFromSession(current)
          const heldItemIds = [...new Set([...(memory.heldItemIds ?? []), ...tagged])].slice(-24)
          await tx.update(gameSessions)
            .set({ story_memory: { ...current.story_memory, heldItemIds }, updated_at: new Date() })
            .where(eq(gameSessions.id, session_id))
          const storyGrants = storyItemIdsForGrants(rawNarration, tagged)
          if (storyGrants.length) await insertStoryItemGrants(tx, livePlayer.id, storyGrants)
        })
      }
    }
  }

  if (turnStamp) {
    void persistStoryMemoryAfterTurn(
      session_id,
      actionForDm,
      recovered.narration,
      effectiveNsfw,
      player.id,
      turnStamp,
      tagged,
      parsed.bondEvents,
      moveTags,
      parsed.canonTags,
      {
        damageTaken: parsed.damageTaken,
        healed: parsed.healed,
        shortRest: parsed.shortRest,
        longRest: parsed.longRest,
        newLocation: parsed.newLocation,
        mapArrival: arrival ?? undefined,
        inventoryStoryItemIds: [
          ...new Set([...(campaignMemoryFromSession(session).heldItemIds ?? []), ...tagged]),
        ],
      },
      opts.exploreTurn,
    )
  } else if (isDiceResult) {
    await settleQuestAfterDiceTurn(session_id, player.id, actionForDm, parsed.canonTags.quests)
  }

  // Context budget: fold older events into the rolling summary when enough
  // have accumulated (no-op most turns; uses the cheap utility model).
  // The summary is a second model call. It must not keep the player's turn
  // request open after the narration they are reading has already been saved.
  void maybeUpdateStorySummary(session_id)

  // Advance the multiplayer turn after a completed DM exchange. A pending roll
  // request keeps the turn with the actor (they must resolve the roll first).
  if ((session.max_players ?? 1) > 1 && !parsed.diceRollRequested) {
    const sessionPlayers = await db.select({ id: players.id }).from(players)
      .where(eq(players.session_id, session_id))
      .orderBy(players.created_at)
    if (sessionPlayers.length > 1) {
      const idx = sessionPlayers.findIndex((p) => p.id === player.id)
      const next = sessionPlayers[(idx + 1) % sessionPlayers.length]
      await db.update(gameSessions)
        .set({ current_turn_player_id: next.id, updated_at: new Date() })
        .where(eq(gameSessions.id, session_id))
    } else {
      await db.update(gameSessions)
        .set({ current_turn_player_id: null, updated_at: new Date() })
        .where(eq(gameSessions.id, session_id))
    }
  }

  if (!isDiceResult) {
    await rememberClientActionId(session_id, opts.actionId)
  }

  revalidatePath(`/game/${session_id}`, "page")
}

/** Seed templated story memory before the opening stream (no LLM). */
export async function prepareGameStoryOpening(
  session_id: string,
): Promise<{ heroName: string; hasOpening: boolean }> {
  await assertSessionAccess(session_id)

  const [existingNarration] = await db
    .select({ id: gameEvents.id, message: gameEvents.message })
    .from(gameEvents)
    .where(and(eq(gameEvents.session_id, session_id), eq(gameEvents.event_type, "narration")))
    .limit(1)
  if (existingNarration && storedNarrationHasContent(existingNarration.message)) {
    await persistOpeningCompletion(session_id)
    const [p] = await db.select({ character_name: players.character_name }).from(players).where(eq(players.session_id, session_id)).limit(1)
    return { heroName: p?.character_name ?? "Hero", hasOpening: true }
  }

  const sessionPlayers = await db.select().from(players).where(eq(players.session_id, session_id))
  if (sessionPlayers.length === 0) throw new Error("No players found in session")
  const [firstPlayer] = sessionPlayers
  if (!firstPlayer.character_name) throw new Error("Player has not created a character yet")

  const openingMeta = characterMetaFromConditions(
    Array.isArray(firstPlayer.conditions) ? firstPlayer.conditions : [],
  )
  const openingHeroFields = heroMemoryFields(
    firstPlayer.character_name ?? "Hero",
    openingMeta,
    firstPlayer.character_race,
  )
  const openingSeed = memorySeedFromMeta(openingMeta, {
    pronouns: openingMeta?.pronouns ?? "she/her",
    loveInterest: openingMeta?.loveInterest ?? "anyone",
  })
  const seedMemory = createEmptyStoryMemory({
    ...openingSeed,
    ...(openingHeroFields.lookVibe ? { lookVibe: openingHeroFields.lookVibe } : {}),
    ...(openingHeroFields.pacingNote ? { pacingNote: openingHeroFields.pacingNote } : {}),
  })
  const [existingMemoryRow] = await db
    .select({ story_memory: gameSessions.story_memory })
    .from(gameSessions)
    .where(eq(gameSessions.id, session_id))
    .limit(1)
  const previous = storyMemoryFromDb(existingMemoryRow?.story_memory, seedMemory)
  // The unfinished chapter is already an opening. Re-seeding it would return
  // a player in the garden or tavern to the scenario's court location.
  if (previous.tideglass && !isTideComplete(previous.tideglass)) {
    // The Harbor board shows the ferry opening itself and never streams this
    // path. Write opening_done here so the first quest step can finish.
    await persistOpeningCompletion(session_id)
    return { heroName: firstPlayer.character_name, hasOpening: false }
  }
  const scenario = starterScenarioById(sanitizeStarterScenarioId(previous.starterScenarioId))
  const custom = scenario ? undefined : parseCustomWorld(previous.customWorld)
  const archivedAt = parseArchivedAt(previous.archivedAt)
  const pacingNote = parsePacingNote(previous.pacingNote)
  const pinnedFacts = parsePinnedFacts(previous.pinnedFacts)
  const dmLength = parseDmLength(previous.dmLength)
  const playerNotes = parsePlayerNotes(previous.playerNotes)
  const turnReactions = parseTurnReactions(previous.turnReactions)
  const base: StoryMemory = {
    ...seedMemory,
    journal: previous.journal,
    ...(previous.tideglass ? { tideglass: previous.tideglass } : {}),
    ...(previous.courtRecord ? { courtRecord: previous.courtRecord } : {}),
    player: {
      ...seedMemory.player,
      ...(previous.player.craft ? { craft: previous.player.craft } : {}),
      difficulty: previous.player.difficulty ?? seedMemory.player.difficulty,
      rescuesUsed: previous.player.rescuesUsed ?? seedMemory.player.rescuesUsed,
    },
    ...(previous.partyGate && previous.partyGate.kickedUserIds.length > 0 ? { partyGate: previous.partyGate } : {}),
    ...(scenario ? { starterScenarioId: scenario.id } : {}),
    ...(archivedAt ? { archivedAt } : {}),
    ...(pacingNote ? { pacingNote } : {}),
    ...(pinnedFacts ? { pinnedFacts } : {}),
    ...(dmLength ? { dmLength } : {}),
    ...(playerNotes ? { playerNotes } : {}),
    ...(turnReactions ? { turnReactions } : {}),
  }
  const withHook: StoryMemory = scenario
    ? applyStarterScenario(base, scenario)
    : custom
      ? applyCustomWorld(base, custom)
      : {
          ...base,
          hook: {
            threat: ELDORIA_CENTRAL_MYSTERY.hook,
            patron: "Gran Hesk of the Tarnished Flagon — or whoever you choose to trust",
            secret: "Someone in Rivervale is trading names to the Hollow Crown",
          },
        }
  await db
    .update(gameSessions)
    .set({ story_memory: withHook as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(and(eq(gameSessions.id, session_id), unchangedCraft(existingMemoryRow?.story_memory)))

  if (scenario) {
    await db
      .update(players)
      .set({ location: scenario.location, updated_at: new Date() })
      .where(eq(players.session_id, session_id))
  } else if (custom) {
    await db
      .update(players)
      .set({ location: custom.location, updated_at: new Date() })
      .where(eq(players.session_id, session_id))
  }

  return { heroName: firstPlayer.character_name, hasOpening: false }
}

export async function streamGameStoryOpening(
  session_id: string,
  opts?: {
    onDelta?: (text: string) => void
    onNarrationReady?: () => void
    onStreamReset?: () => void
  },
): Promise<void> {
  await assertSessionAccess(session_id)
  await ensureGameStoryInitialized(session_id, opts)
}

export async function initializeGameStory(session_id: string): Promise<void> {
  const prep = await prepareGameStoryOpening(session_id)
  if (!prep.hasOpening) await streamGameStoryOpening(session_id)
}

function storedNarrationHasContent(message: string): boolean {
  return !isBlankDmCompletion(decodeNarrationMessage(message).narration)
}

async function deleteEmptyNarrationEvents(session_id: string): Promise<void> {
  const rows = await db.select({ id: gameEvents.id, message: gameEvents.message }).from(gameEvents)
    .where(and(eq(gameEvents.session_id, session_id), eq(gameEvents.event_type, "narration")))
  for (const row of rows) {
    if (!storedNarrationHasContent(row.message)) {
      await db.delete(gameEvents).where(eq(gameEvents.id, row.id))
    }
  }
}

async function clearStaleStoryInitLocks(session_id: string): Promise<void> {
  const cutoff = new Date(Date.now() - STORY_INIT_LOCK_TTL_MS)
  await db
    .delete(gameEvents)
    .where(
      and(
        eq(gameEvents.session_id, session_id),
        eq(gameEvents.event_type, "system"),
        or(
          eq(gameEvents.message, STORY_INIT_LOCK_MESSAGE),
          eq(gameEvents.message, STORY_INIT_LEGACY_PREP_MESSAGE),
        ),
        lt(gameEvents.created_at, cutoff),
      ),
    )
}

async function clearAllStoryInitLocks(session_id: string): Promise<void> {
  await db
    .delete(gameEvents)
    .where(
      and(
        eq(gameEvents.session_id, session_id),
        eq(gameEvents.event_type, "system"),
        or(
          eq(gameEvents.message, STORY_INIT_LOCK_MESSAGE),
          eq(gameEvents.message, STORY_INIT_LEGACY_PREP_MESSAGE),
        ),
      ),
    )
}

async function waitForOpeningNarration(
  session_id: string,
  attempts = Math.ceil(STORY_INIT_LOCK_TTL_MS / 500) + 8,
): Promise<void> {
  for (let i = 0; i < attempts; i++) {
    const [row] = await db
      .select({ id: gameEvents.id, message: gameEvents.message })
      .from(gameEvents)
      .where(and(eq(gameEvents.session_id, session_id), eq(gameEvents.event_type, "narration")))
      .limit(1)
    if (row && storedNarrationHasContent(row.message)) return

    const [lock] = await db
      .select({ id: gameEvents.id, message: gameEvents.message, created_at: gameEvents.created_at })
      .from(gameEvents)
      .where(
        and(
          eq(gameEvents.session_id, session_id),
          eq(gameEvents.event_type, "system"),
          or(
            eq(gameEvents.message, STORY_INIT_LOCK_MESSAGE),
            eq(gameEvents.message, STORY_INIT_LEGACY_PREP_MESSAGE),
          ),
        ),
      )
      .orderBy(desc(gameEvents.created_at))
      .limit(1)
    if (lock && isStoryInitLockMessage(lock.message) && !isStoryInitLockFresh(lock.created_at)) {
      await db.delete(gameEvents).where(eq(gameEvents.id, lock.id))
      throw new Error("STORY_INIT_STALE_LOCK_CLEARED")
    }

    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(STORY_INIT_FAILED)
}

function catalogIdsFromItemTags(text: string): string[] {
  const re = /\[\s*ITEM_GAINED\s*:\s*([^,\]]+)/gi
  const ids: string[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(text))) {
    const hit = ITEM_BY_NAME[match[1].trim().toLowerCase()]
    if (hit && !ids.includes(hit.id)) ids.push(hit.id)
  }
  return ids
}

function storyItemIdsForGrants(text: string, catalogIds: string[]): string[] {
  const ids = new Set<string>()
  const re = /\[\s*ITEM_GAINED\s*:\s*([^,\]]+)/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(text))) {
    const token = match[1].trim()
    const byId = storyItemById(token)
    if (byId) ids.add(byId.id)
    const byName = STORY_ITEMS.find(
      (item) => item.name.toLowerCase() === token.toLowerCase(),
    )
    if (byName) ids.add(byName.id)
  }
  for (const item of STORY_ITEMS) {
    if (item.libraryId && catalogIds.includes(item.libraryId)) ids.add(item.id)
  }
  return [...ids]
}

function presentNpcIdsFromMemory(memory: StoryMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) {
      ids.push(byName.id)
      continue
    }
    const comp =
      memory.companions.find((c) => c.id === token) ??
      memory.companions.find((c) => c.name === token)
    if (comp) ids.push(comp.id)
  }
  return ids
}

async function insertStoryItemGrants(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  playerId: string,
  storyItemIds: string[],
) {
  if (!storyItemIds.length) return
  const owned = await tx.select().from(inventory).where(eq(inventory.player_id, playerId))
  for (const storyItemId of storyItemIds) {
    const item = storyItemById(storyItemId)
    if (!item) continue
    const existing = owned.find((row) => {
      const props = row.properties as Record<string, unknown> | null
      return props?.storyItemId === storyItemId
    })
    if (existing) {
      await tx.update(inventory)
        .set({ quantity: (existing.quantity ?? 1) + 1 })
        .where(eq(inventory.id, existing.id))
      continue
    }
    await tx.insert(inventory).values({
      player_id: playerId,
      item_name: item.name,
      item_type: "gear",
      description: item.story,
      quantity: 1,
      is_equipped: false,
      properties: buildStoryInventoryProperties(storyItemId),
    })
  }
}

async function insertCatalogGrants(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  playerId: string,
  ids: string[],
) {
  for (const id of ids) {
    const item = lookupItem(id)
    if (!item) continue
    await tx.insert(inventory).values({
      player_id: playerId,
      item_name: item.name,
      item_type: item.itemType,
      description: item.sensory,
      quantity: 1,
      is_equipped: false,
    })
  }
}

/** Resolve the NPC from the player's structured explore action; never infer one from narration. */
function interactedNpcFromExploreTurn(
  request: ExploreActionRequest | undefined,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  if (!request) return undefined
  const parsed = exploreActionRequestSchema.safeParse(request)
  if (!parsed.success) return undefined
  const { action } = parsed.data
  if ((action.verb !== "talk" && action.verb !== "flirt") || action.target?.kind !== "npc") return undefined
  const current = location ? resolveLocationId(location) : null
  if (!current || resolveLocationId(parsed.data.locationId) !== current) return undefined
  const raw = getExploreSceneByLocationId(parsed.data.locationId)
  if (!raw) return undefined
  const hotspot = sceneForRenderer(raw).hotspots.find(
    (h) => h.id === action.target!.id || h.refId === action.target!.id,
  )
  if (!hotspot || hotspot.type !== "npc") return undefined
  const npcId = talkDialogueNpcId(hotspot.refId ?? hotspot.id.replace(/^hs-npc-/, ""))
  if (!npcId || memory.world?.deadNpcIds?.some((id) => talkDialogueNpcId(id) === npcId)) return undefined
  return npcId
}

const NPC_TITLE_STOPWORDS = new Set([
  "lord", "lady", "captain", "bailiff", "sister", "brother", "master", "mistress",
  "elder", "gran", "old", "the", "of", "harbor", "warden", "keeper",
])

/**
 * Resolve an explicitly named present NPC from the player's own action text when no
 * structured Explore hotspot click was sent. Never infers from AI narration or pronouns.
 */
function interactedNpcFromNamedPlayerAction(
  actionText: string | undefined,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  const text = actionText?.trim()
  if (!text || !location) return undefined
  const lower = text.toLowerCase()
  const candidates = new Map<string, Set<string>>()
  const addCandidate = (rawId: string | undefined, label: string | undefined) => {
    if (!rawId) return
    const id = talkDialogueNpcId(rawId)
    if (!id) return
    if (memory.world?.deadNpcIds?.some((dead) => talkDialogueNpcId(dead) === id)) return
    const names = candidates.get(id) ?? new Set<string>()
    if (label?.trim()) names.add(label.trim().toLowerCase())
    const fromId = id.replaceAll("_", " ").trim().toLowerCase()
    if (fromId) names.add(fromId)
    candidates.set(id, names)
  }

  const raw = getExploreSceneByLocationId(location)
  if (raw) {
    for (const h of sceneForRenderer(raw).hotspots) {
      if (h.type === "npc") {
        addCandidate(h.refId ?? h.id.replace(/^hs-npc-/, ""), h.label)
      }
    }
  }
  for (const npcId of presentNpcIdsFromMemory(memory)) {
    const npcRow = (memory.npcs ?? []).find((n) => talkDialogueNpcId(n.name) === talkDialogueNpcId(npcId))
    addCandidate(npcId, npcRow?.name)
  }

  const matchedIds = new Set<string>()
  for (const [id, names] of candidates) {
    for (const full of names) {
      const escaped = full.replace(/[.*+?^$()|[\]\\]/g, "\\$&")
      if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
        matchedIds.add(id)
        break
      }
      const tokens = full.split(/\s+/).filter((t) => t.length >= 4 && !NPC_TITLE_STOPWORDS.has(t))
      if (tokens.some((tok) => new RegExp(`\\b${tok.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))) {
        matchedIds.add(id)
        break
      }
    }
  }
  if (matchedIds.size !== 1) return undefined
  return [...matchedIds][0]
}

/**
 * A dice follow-up has no explore payload. Recover the NPC when the preceding
 * player action is the canonical talk sentence or explicitly names one present NPC.
 */
function interactedNpcFromPreviousPlayerAction(
  message: string | undefined,
  characterName: string,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  const prefix = "**" + characterName + ":** "
  if (!message?.startsWith(prefix) || !location) return undefined
  const text = message.slice(prefix.length)
  const raw = getExploreSceneByLocationId(location)
  if (raw) {
    const matches = sceneForRenderer(raw).hotspots.filter(
      (h) => h.type === "npc" && (text === "I talk to " + h.label + "." || text === "I flirt with " + h.label + "."),
    )
    const ids = [...new Set(matches.map((h) => talkDialogueNpcId(h.refId ?? h.id.replace(/^hs-npc-/, ""))))]
    if (ids.length === 1 && ids[0] && !memory.world?.deadNpcIds?.some((id) => talkDialogueNpcId(id) === ids[0])) {
      return ids[0]
    }
  }
  return interactedNpcFromNamedPlayerAction(text, memory, location)
}

/** Dice follow-ups have no turn snapshot, so quest checks settle here instead. */
async function settleQuestAfterDiceTurn(
  sessionId: string,
  playerId: string,
  playerAction: string,
  questTags: { questId: string; stepId: string }[],
): Promise<void> {
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  const [actor] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.id, playerId)))
    .limit(1)
  if (!session || !actor) return
  const fallback = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const memory = storyMemoryFromDb(session.story_memory, fallback)
  const [previousAction] = (await db.select().from(gameEvents).where(and(
    eq(gameEvents.session_id, sessionId),
    eq(gameEvents.player_id, playerId),
    eq(gameEvents.event_type, "player_action"),
  )).orderBy(desc(gameEvents.created_at), desc(gameEvents.id)).limit(1))
  const interactedNpcId = interactedNpcFromPreviousPlayerAction(
    previousAction?.message,
    String(actor.character_name),
    memory,
    resolveLocationId(memory.world?.currentLocationId) ??
      resolveLocationId(memory.scene?.where) ??
      resolveLocationId(actor.location),
  )
  const settled = settleAuthoredTurnOnSave(memory, {
    locationId:
      resolveLocationId(memory.world?.currentLocationId) ??
      resolveLocationId(memory.scene?.where) ??
      resolveLocationId(actor.location) ??
      "loc_harbor_docks",
    turn: memory.facts?.length ?? 0,
    presentNpcIds: presentNpcIdsFromMemory(memory),
    storyItemIds: memory.heldItemIds ?? [],
    flags: readQuestFlags(memory),
    lastChoiceText: playerAction,
    ...(interactedNpcId ? { interactedNpcId } : {}),
    questTags,
  })
  const credited = creditQuestCompletions(settled.memory, settled.completions)
  await db
    .update(gameSessions)
    .set({
      story_memory: credited.memory as unknown as Record<string, unknown>,
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, sessionId))
}

async function persistStoryMemoryAfterTurn(
  session_id: string,
  playerAction: string,
  dmNarration: string,
  mature: boolean,
  actorId: string,
  turnStamp: string,
  taggedItemIds: string[],
  bondEvents: ParsedBondTag[] = [],
  moveTags: Array<{ npcId: string; locationId: string }> = [],
  canonTags: ParseCanonTagsResult = {
    facts: [],
    wounds: [],
    vows: [],
    flags: [],
    boss: [],
    itemUsed: [],
    itemGainedStory: [],
    quests: [],
    callbacks: [],
    rejected: [],
  },
  canonMechanics: import("@/lib/game/canon/types").CanonTurnMechanics = {
    damageTaken: 0,
    healed: 0,
    shortRest: false,
    longRest: false,
    inventoryStoryItemIds: [],
  },
  exploreTurn?: ExploreActionRequest,
): Promise<void> {
  try {
    const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
    if (!session) return
    const [actor] = await db.select().from(players)
      .where(and(eq(players.session_id, session_id), eq(players.id, actorId))).limit(1)
    if (!actor) return
    const meta = characterMetaFromConditions(Array.isArray(actor?.conditions) ? actor.conditions : [])
    const seed = memorySeedFromMeta(meta, {
      pronouns: meta?.pronouns ?? "she/her",
      loveInterest: meta?.loveInterest ?? "story-first",
    })
    const heroFields = heroMemoryFields(actor?.character_name ?? "Hero", meta, actor?.character_race)
    const fallback = createEmptyStoryMemory({
      ...seed,
      ...(heroFields.lookVibe ? { lookVibe: heroFields.lookVibe } : {}),
      ...(heroFields.pacingNote ? { pacingNote: heroFields.pacingNote } : {}),
    })
    let base = storyMemoryFromDb(session.story_memory, fallback)
    if (base.lastTurn?.capturedAt !== turnStamp) return
    // A player can use or discard a dose while memory is being written.
    // Exclude those same tags even if the updated bag no longer contains them.
    const heldBefore = [...(base.heldItemIds ?? []), ...taggedItemIds]
    if (!base.lookVibe && heroFields.lookVibe) {
      base = { ...base, lookVibe: heroFields.lookVibe }
    }
    if (!base.pacingNote && heroFields.pacingNote) {
      base = { ...base, pacingNote: heroFields.pacingNote }
    }
    const memoryResult = await updateStoryMemoryFromTurn({
      memory: base,
      playerAction,
      dmNarration,
      mature,
    })
    const withCanon = (memory: StoryMemory) =>
      hydrateCanonFields(
        memory,
        canonHydrateHeroFields({
          name: actor?.character_name ?? "Hero",
          pronouns: meta?.pronouns,
          lookVibe: heroFields.lookVibe,
        }),
      )
    let updated = withCanon(memoryResult.memory)
    const turn = updated.facts?.length ?? 0
    const day = readWorldClock(updated as unknown as Record<string, unknown>).day
    if (playerAction.trim() === MILESTONE_BUTTONS.friendship) {
      const present = presentNpcIdsFromMemory(updated)
      const target = [...updated.companions, ...updated.npcs].find(
        (row) => row.romanceable && present.includes(row.id),
      )
      if (target) updated = withCanon(applyRomanceDecline(updated, target.id))
    }
    const deadNpcIds = new Set(updated.world?.deadNpcIds ?? [])
    const filteredBonds = bondEvents.filter((tag) => {
      if (!deadNpcIds.has(tag.npcId)) return true
      logger.warn("canon_tag_rejected", {
        sessionId: session_id,
        tag: `BOND:${tag.npcId}`,
        reason: "dead_npc",
      })
      return false
    })
    const filteredMoves = moveTags.filter((tag) => {
      if (!deadNpcIds.has(tag.npcId)) return true
      logger.warn("canon_tag_rejected", {
        sessionId: session_id,
        tag: `MOVE:${tag.npcId}`,
        reason: "dead_npc",
      })
      return false
    })

    updated = withCanon(applyBondTagsToMemory(updated, filteredBonds, {
      day,
      turn,
      presentNpcIds: presentNpcIdsFromMemory(updated),
    }))
    if (filteredMoves.length) {
      updated = withCanon(applyMoveTagsToMemory(
        updated,
        filteredMoves as Array<{ npcId: string; locationId: import("@/lib/game/locations").LocationId }>,
      ))
    }

    const canonValidation = validateTurnAgainstCanon(updated, canonTags, {
      damageTaken: canonMechanics.damageTaken,
      healed: canonMechanics.healed,
      shortRest: canonMechanics.shortRest,
      longRest: canonMechanics.longRest,
      newLocation: canonMechanics.newLocation,
      inventoryStoryItemIds: canonMechanics.inventoryStoryItemIds,
    })
    for (const row of canonValidation.rejected) {
      logger.warn("canon_tag_rejected", {
        sessionId: session_id,
        tag: row.tag.slice(0, 120),
        reason: row.reason,
      })
    }
    updated = withCanon(applyCanonTags(updated, canonValidation))
    updated = withCanon(bumpCanonTurnCount(updated))

    const clock = readWorldClock(updated as unknown as Record<string, unknown>)
    const lastAdvance = updated.lastClockAdvanceTurn ?? 0
    const nextClock = clockAfterPlayerTurns(clock, turn, lastAdvance)
    const clockSteps = Math.floor((turn - lastAdvance) / TURNS_PER_CLOCK_STEP)
    updated = {
      ...updated,
      clock: nextClock,
      ...(clockSteps > 0 ? { lastClockAdvanceTurn: turn } : {}),
    }
    const clichés = bannedClicheHits(dmNarration)
    if (clichés.length > 0) {
      const prev = updated.avoidPhrases ?? []
      updated = {
        ...updated,
        avoidPhrases: [...clichés, ...prev].filter((p, i, arr) => arr.indexOf(p) === i).slice(0, 12),
      }
    }
    const { consumePresentedCues } = await import("@/lib/game/relationship-arcs")
    updated = withCanon(consumePresentedCues(base, updated))
    const arrivalLabel = canonMechanics.mapArrival ?? canonMechanics.newLocation
    const arrivalLocId = arrivalLabel ? resolveLocationId(arrivalLabel) : undefined
    await db.transaction(async (tx) => {
      const [freshRow] = await tx
        .select({ story_memory: gameSessions.story_memory })
        .from(gameSessions)
        .where(and(
          eq(gameSessions.id, session_id),
          sqlOp`${gameSessions.story_memory}->'lastTurn'->>'capturedAt' = ${turnStamp}`,
        ))
        .for("update")
      // Rewind and later turns supersede delayed narrator results, including grants.
      if (!freshRow) return
      const freshMemory = storyMemoryFromDb(freshRow.story_memory, fallback)
      // Older quest clients may leave the narrator stamp in place. Never
      // attach facts or rewards from a different step or outing revision.
      if (JSON.stringify(base.tideglass) !== JSON.stringify(freshMemory.tideglass)) return
      updated = withCanon(replaceBookmarks(updated, freshMemory.bookmarks))
      updated.player = { ...updated.player, craft: freshMemory.player.craft }
      if (freshMemory.tideglass) updated.tideglass = freshMemory.tideglass
      if (freshMemory.courtRecord) updated.courtRecord = freshMemory.courtRecord
      updated = withCanon(applyFreshTurnReactions(
        applyFreshPlayerNotes(
          applyFreshDmLength(
            applyFreshPinnedFacts(
              applyFreshPacingNote(updated, freshMemory.pacingNote),
              freshMemory.pinnedFacts,
            ),
            freshMemory.dmLength,
          ),
          freshMemory.playerNotes,
        ),
        freshMemory.turnReactions,
      ))
      const before = new Set([...heldBefore, ...(freshMemory.heldItemIds ?? [])])
      const additions = (updated.heldItemIds ?? []).filter((id) => !before.has(id))
      if (updated.heldItemIds || freshMemory.heldItemIds || additions.length) {
        updated.heldItemIds = [...(freshMemory.heldItemIds ?? []), ...additions].slice(-24)
      }
      if (freshMemory.trackedQuestId) updated.trackedQuestId = freshMemory.trackedQuestId
      else delete updated.trackedQuestId
      const activeLocationId =
        resolveLocationId(updated.world?.currentLocationId) ??
        resolveLocationId(updated.scene?.where) ??
        resolveLocationId(actor.location)
      const interactedNpcId =
        interactedNpcFromExploreTurn(exploreTurn, updated, activeLocationId) ??
        interactedNpcFromNamedPlayerAction(playerAction, updated, activeLocationId)
      const settled = settleAuthoredTurnOnSave(updated, {
        ...(interactedNpcId ? { interactedNpcId } : {}),
        locationId:
          resolveLocationId(updated.world?.currentLocationId) ??
          resolveLocationId(updated.scene?.where) ??
          resolveLocationId(actor.location) ??
          "loc_harbor_docks",
        turn: updated.facts?.length ?? 0,
        presentNpcIds: presentNpcIdsFromMemory(updated),
        storyItemIds: updated.heldItemIds ?? [],
        flags: readQuestFlags(updated),
        timeOfDay: updated.scene?.timeOfDay,
        regionId: undefined,
        roomId: updated.world?.currentRoomId,
        lastChoiceText: playerAction,
        questTags: canonValidation.accepted.quests.map((tag) => ({
          questId: tag.questId,
          stepId: tag.stepId,
        })),
      })
      updated = withCanon(settled.memory)
      const questItemIds = settled.itemGrants
        .map((item) => item.id)
        .filter((id) => !(updated.heldItemIds ?? []).includes(id) && !before.has(id))
      if (questItemIds.length) {
        updated.heldItemIds = [...new Set([...(updated.heldItemIds ?? []), ...questItemIds])].slice(-24)
      }
      const credited = creditQuestCompletions(updated, settled.completions)
      updated = withCanon(credited.memory)
      const relationshipClock = readWorldClock(updated as unknown as Record<string, unknown>)
      const serializedRelationships = serializeRelationshipState({
        clockDay: relationshipClock.day,
        companions: (updated.companions ?? []).map((comp) => ({
          npcId: comp.id,
          affinity: comp.affection ?? 0,
          approval: comp.affection ?? 0,
          trust: comp.trust ?? 0,
          tension: comp.tension ?? 0,
          stage: comp.stage ?? "stranger",
          giftsReceived: [],
          milestonesUnlocked: [],
          following: false,
          recruited: comp.recruited === true,
        })),
      })
      let storyPayload: Record<string, unknown> = keepFreshClientActionId(freshRow.story_memory, {
        ...(freshRow.story_memory as Record<string, unknown>),
        ...(updated as unknown as Record<string, unknown>),
        relationships: serializedRelationships,
      })
      const heldLocation = resolveLocationId(freshMemory.world?.currentLocationId)
      const sceneLocation = resolveLocationId(freshMemory.scene?.where)
      if (arrivalLocId) storyPayload = confirmMapArrivalInMemory(storyPayload, arrivalLocId, { respectLocks: true })
      else if (heldLocation && (!sceneLocation || !sameLocationId(heldLocation, sceneLocation))) {
        storyPayload = confirmMapArrivalInMemory(storyPayload, heldLocation, { respectLocks: true })
      }
      await tx.update(gameSessions)
        .set({ story_memory: storyPayload, updated_at: new Date() })
        .where(eq(gameSessions.id, session_id))
      if (credited.xp > 0 || credited.gold > 0) {
        const [live] = await tx.select().from(players).where(eq(players.id, actor.id))
        if (live) {
          let level = live.level
          const xp = live.experience_points + credited.xp
          let hp = live.hit_points
          let maxHp = live.max_hit_points
          let slots = { ...((live.spell_slots ?? {}) as Record<string, number>) }
          let slotsMax = { ...((live.spell_slots_max ?? {}) as Record<string, number>) }
          while (shouldLevelUp(level, xp)) {
            const newLevel = level + 1
            const classHitDie = CANONICAL_CLASSES[live.character_class?.toLowerCase() ?? ""]?.hitDie ?? 10
            const hpIncrease = rollHitPointIncrease(live.constitution, classHitDie)
            const newMaxSlots = slotsForLevel(live.character_class ?? "", newLevel)
            const nextSlots: Record<string, number> = {}
            for (const [lvl, max] of Object.entries(newMaxSlots)) {
              const gained = max - (slotsMax[lvl] ?? 0)
              nextSlots[lvl] = Math.min(max, Math.max(0, (slots[lvl] ?? 0) + Math.max(0, gained)))
            }
            level = newLevel
            hp += hpIncrease
            maxHp += hpIncrease
            slots = nextSlots
            slotsMax = newMaxSlots
          }
          await tx.update(players)
            .set({
              experience_points: xp,
              gold: live.gold + credited.gold,
              level,
              hit_points: hp,
              max_hit_points: maxHp,
              spell_slots: slots,
              spell_slots_max: slotsMax,
              updated_at: new Date(),
            })
            .where(eq(players.id, actor.id))
        }
      }
      const ownedRows = await tx.select().from(inventory).where(eq(inventory.player_id, actor.id))
      const ownedNames = new Set(ownedRows.map((row) => row.item_name))
      const catalogAdds = [...additions, ...questItemIds].filter((id) => {
        const item = lookupItem(id)
        return item ? !ownedNames.has(item.name) : false
      })
      await insertCatalogGrants(tx, actor.id, catalogAdds)
      const storyGrants = [
        ...new Set([
          ...storyItemIdsForGrants(dmNarration, [...additions, ...taggedItemIds]),
          ...questItemIds.filter((id) => storyItemById(id)),
        ]),
      ]
      if (storyGrants.length) await insertStoryItemGrants(tx, actor.id, storyGrants)
    })

    const ownerId = session.owner_user_id
    const contentMode = mature ? "mature" : "standard"
    for (const attempt of memoryResult.attempts) {
      await recordAiCall({
        userId: ownerId,
        kind: "memory",
        callType: "memory_update",
        provider: attempt.provider,
        modelName: attempt.modelName,
        sessionId: session_id,
        promptTokens: attempt.inputTokens,
        completionTokens: attempt.outputTokens,
        status: attempt.status,
        contentMode,
      })
    }
  } catch (err) {
    logger.warn("story_memory_persist_failed", { sessionId: session_id, err: String(err) })
  }
}

async function ensureGameStoryInitialized(
  session_id: string,
  streamOpts?: {
    onDelta?: (text: string) => void
    onNarrationReady?: () => void
    onStreamReset?: () => void
  },
  initAttempt = 0,
): Promise<void> {
  const MAX_INIT_ATTEMPTS = 3

  await clearStaleStoryInitLocks(session_id)

  const [existingNarration] = await db
    .select({ id: gameEvents.id, message: gameEvents.message })
    .from(gameEvents)
    .where(and(eq(gameEvents.session_id, session_id), eq(gameEvents.event_type, "narration")))
    .limit(1)
  if (existingNarration) {
    if (storedNarrationHasContent(existingNarration.message)) {
      await persistOpeningCompletion(session_id)
      return
    }
    await db.delete(gameEvents).where(eq(gameEvents.id, existingNarration.id))
  }

  const [activeLock] = await db
    .select({ id: gameEvents.id, created_at: gameEvents.created_at, message: gameEvents.message })
    .from(gameEvents)
    .where(
      and(
        eq(gameEvents.session_id, session_id),
        eq(gameEvents.event_type, "system"),
        or(
          eq(gameEvents.message, STORY_INIT_LOCK_MESSAGE),
          eq(gameEvents.message, STORY_INIT_LEGACY_PREP_MESSAGE),
        ),
      ),
    )
    .orderBy(desc(gameEvents.created_at))
    .limit(1)

  if (
    activeLock &&
    isStoryInitLockMessage(activeLock.message) &&
    isStoryInitLockFresh(activeLock.created_at)
  ) {
    try {
      await waitForOpeningNarration(session_id)
      return
    } catch (err) {
      if (err instanceof Error && err.message === "STORY_INIT_STALE_LOCK_CLEARED") {
        if (initAttempt < MAX_INIT_ATTEMPTS) {
          return ensureGameStoryInitialized(session_id, streamOpts, initAttempt + 1)
        }
      }
      throw err
    }
  }
  if (activeLock && isStoryInitLockMessage(activeLock.message)) {
    await db.delete(gameEvents).where(eq(gameEvents.id, activeLock.id))
  }

  const lockId = randomUUID()
  let lockHeld = false
  try {
    await db.insert(gameEvents).values({
      id: lockId,
      session_id,
      event_type: "system",
      message: STORY_INIT_LOCK_MESSAGE,
    })
    lockHeld = true
  } catch (err) {
    logger.warn("story_init_lock_contention", { sessionId: session_id, err: String(err) })
    try {
      await waitForOpeningNarration(session_id)
      return
    } catch (waitErr) {
      if (
        waitErr instanceof Error &&
        waitErr.message === "STORY_INIT_STALE_LOCK_CLEARED" &&
        initAttempt < MAX_INIT_ATTEMPTS
      ) {
        return ensureGameStoryInitialized(session_id, streamOpts, initAttempt + 1)
      }
      throw waitErr
    }
  }

  try {
    // Get all players
    const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))

  if (sessionPlayers.length === 0) {
    throw new Error("No players found in session")
  }

  const [firstPlayer] = sessionPlayers

  if (!firstPlayer.character_name) {
    throw new Error("Player has not created a character yet")
  }

  let spellList: string[] = []
  if (firstPlayer.spells) {
    try {
      spellList = typeof firstPlayer.spells === "string" ? JSON.parse(firstPlayer.spells) : firstPlayer.spells as string[]
    } catch (err) {
      logger.warn("story_init_spell_list_parse_failed", { playerId: firstPlayer.id, err: String(err) })
      spellList = []
    }
  }

  const [sessionRow] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
  const openingMemory = storyMemoryFromDb(
    sessionRow?.story_memory,
    createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
    }),
  )
  const openingScenario = starterScenarioById(sanitizeStarterScenarioId(openingMemory.starterScenarioId))
  const openingWorld = openingScenario ? undefined : parseCustomWorld(openingMemory.customWorld)
  const harborMoves = openingMemory.tideglass?.moves ?? []
  const harborTideEmpty =
    openingScenario?.id === "sunken-court" && sessionPlayers.length === 1 && harborMoves.length === 0
  const harborPort = harborTideEmpty ? portForLocation(firstPlayer.location) : undefined
  if (harborPort) {
    try {
      const authored = openingForHarborPort(harborPort)
      await addGameEvent(
        session_id,
        "narration",
        encodeNarrationMessage(authored.sceneAndDialogue, authored.choices),
      )
      await persistOpeningCompletion(session_id)
      streamOpts?.onNarrationReady?.()
      return
    } catch (err) {
      logger.warn("harbor_opening_persist_failed", { sessionId: session_id, err: String(err) })
      await addGameEvent(session_id, "narration", harborOpeningFallback(harborPort))
      await persistOpeningCompletion(session_id)
      streamOpts?.onNarrationReady?.()
      return
    }
  }
  const arrival = openingScenario?.id === "sunken-court" ? courtArrival(openingMemory.tideglass) : undefined
  const sceneLine = openingScenario
    ? [openingSceneLine(openingScenario), arrival?.cue].filter(Boolean).join(" ")
    : openingWorld
      ? customWorldSceneLine(openingWorld)
      : openingSceneLine(undefined)
  const fallbackNarration = openingScenario
    ? arrival?.fallback ?? openingFallbackFor(openingScenario)
    : openingWorld
      ? customWorldFallback(openingWorld)
      : openingFallbackFor(undefined)
  const actorAdult = await isAdultAccount()
  const everySeatAdult = (
    await Promise.all(
      sessionPlayers.map((p) => (p.user_id ? isAdultUserId(p.user_id) : Promise.resolve(false))),
    )
  ).every(Boolean)
  const openingMeta = characterMetaFromConditions(
    Array.isArray(firstPlayer.conditions) ? firstPlayer.conditions : [],
  )
  const playerIntro = openingMeta
    ? formatCharacterIdentityForPrompt(
        firstPlayer.character_name || "Unnamed",
        openingMeta,
        `${openingMeta.archetypeTitle} in a ${firstPlayer.background || "mysterious"} past`,
      )
    : `${firstPlayer.character_name}, a ${firstPlayer.alignment || "determined"} ${firstPlayer.character_race} ${firstPlayer.character_class} with a ${firstPlayer.background || "mysterious"} background${spellList.length > 0 ? `, wielding the powers of ${spellList.slice(0, 3).join(", ")}` : ""}`

  const loveHint =
    openingMeta?.loveInterest === "men"
      ? " When romance or flirtation appears, lean toward a consenting fictional adult man (21+) the protagonist might connect with."
      : openingMeta?.loveInterest === "women"
        ? " When romance or flirtation appears, lean toward a consenting fictional adult woman (21+) the protagonist might connect with."
        : openingMeta
          ? " Romance or flirtation may appear with any consenting fictional adult (21+) the story earns—follow chemistry."
          : ""

  let narration: string
  let aiUnconfigured = false
  const { id: actorUserId } = await requireSignedInAccount()
  const openingNarration = await prepareNarrationContentForSession({
    userId: actorUserId,
    sessionId: session_id,
    sessionContentMode: sessionRow?.content_mode,
    actorAdult,
    everySeatAdult,
    storyMemory: openingMemory,
  })
  const mature = openingNarration.contentMode === "mature"

  const openingAction = `BEGIN THE ADVENTURE — opening chapter of a romantasy novel. I am ${playerIntro}.

${sceneLine}${loveHint} ${
    mature
      ? openingNarration.romanceHeat === "explicit"
        ? "Mature mode is on with explicit romance heat permitted for this verified adult campaign. Follow the player's lead; graphic combat violence is allowed."
        : "Mature mode is on. Respect the current content ceiling and fade preferences. Romance requires consenting fictional adults 21+."
      : "Keep intimacy PG-13: yearning and tension, no explicit sex."
  } End with [CHOICES] and 2–4 concrete actions grounded in this scene. Omit [CHOICES] only on rolls. Never speak my dialogue or decide my feelings.`
  const openingUserId = billableUserId({
    actorUserId,
    ownerUserId: sessionRow?.owner_user_id ?? null,
    seatedPlayers: sessionPlayers.length,
  })
  const canCallAi = hasDmNarrationConfigured(mature)
  let openingTier: Tier = "free"
  if (canCallAi) {
    const [openingBilledUser] = await db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.id, openingUserId))
    const openingQuota = await checkAiQuota(openingUserId, {
      failOpen: isAnonymousEmail(openingBilledUser?.email),
    })
    openingTier = openingQuota.tier
    if (!openingQuota.allowed) {
      narration = fallbackNarration
      const when = openingQuota.window === "day" ? "tomorrow" : "next month"
      const recoveredOpening = recoverDmOutput(narration)
      await addGameEvent(
        session_id,
        "narration",
        encodeNarrationMessage(recoveredOpening.narration, recoveredOpening.choices),
      )
      await persistOpeningCompletion(session_id)
      await addGameEvent(
        session_id,
        "system",
        `You've used your AI turns for now. Your opening is here — the story continues when you add turns or ${when}.`,
      )
      return
    }
    if (openingQuota.creditSpend > 0) {
      const paid = await spendCredits(openingUserId, openingQuota.creditSpend)
      if (!paid) {
        narration = fallbackNarration
        const recoveredOpening = recoverDmOutput(narration)
        await addGameEvent(
          session_id,
          "narration",
          encodeNarrationMessage(recoveredOpening.narration, recoveredOpening.choices),
        )
        await persistOpeningCompletion(session_id)
        return
      }
    }
    const openingBreaker = await evaluateSpendBreaker({
      tier: openingQuota.tier,
      inFlightFollowUp: false,
    })
    if (!openingBreaker.allowed) {
      narration = fallbackNarration
      const recoveredOpening = recoverDmOutput(narration)
      await addGameEvent(
        session_id,
        "narration",
        encodeNarrationMessage(recoveredOpening.narration, recoveredOpening.choices),
      )
      await persistOpeningCompletion(session_id)
      await addGameEvent(
        session_id,
        "system",
        openingBreaker.playerMessage ?? SPEND_BREAKER_GLOBAL_MESSAGE,
      )
      return
    }
    const openingAuditId = await recordAiCall({
      userId: openingUserId,
      kind: "turn",
      sessionId: session_id,
      playerId: firstPlayer.id,
      contentMode: mature ? "mature" : "standard",
      modelName: getTextModelId(),
      provider: "unknown",
      callType: "dm_turn",
    })
    try {
      if (!canCallAi) throw new Error(AI_NOT_CONFIGURED)
      const dmResult = await callDungeonMasterAI(
        session_id,
        firstPlayer.id,
        openingAction,
        openingNarration,
        openingTier,
        streamOpts?.onDelta,
        undefined,
        undefined,
        streamOpts?.onStreamReset,
      )
      narration = dmResult.text
      if (openingAuditId) {
        await updateAiCallCost(openingAuditId, {
          kind: "turn",
          modelName: dmResult.modelName,
          provider: dmResult.provider,
          promptTokens: dmResult.promptTokens ?? null,
          completionTokens: dmResult.completionTokens ?? null,
          status: "ok",
          callType: "dm_turn",
          estimatedCostMicrocents: estimateAiCallCostMicrocents({
            model: dmResult.modelName,
            callType: "dm_turn",
            inputTokens: dmResult.promptTokens,
            outputTokens: dmResult.completionTokens,
          }),
        })
      }
    } catch (err) {
      // AI unavailable at startup — use a static opening so the game is never empty
      aiUnconfigured = err instanceof Error && err.message === AI_NOT_CONFIGURED
      if (openingAuditId) {
        await updateAiCallCost(openingAuditId, {
          kind: "turn",
          status: "error",
          estimatedCostMicrocents: 0,
        })
      }
      logger.error("story_init_dm_unavailable", {
        sessionId: session_id,
        playerId: firstPlayer.id,
        err: String(err),
      })
      narration = fallbackNarration
    }
  } else {
    narration = fallbackNarration
    aiUnconfigured = true
  }

  // Strip any mechanical tags from the opening narration before display
  let recoveredOpening = recoverDmOutput(narration)
    if (isBlankDmCompletion(recoveredOpening.narration)) {
      recoveredOpening = recoverDmOutput(fallbackNarration)
    }
    if (isBlankDmCompletion(recoveredOpening.narration)) {
      throw new Error(STORY_INIT_FAILED)
    }
    await addGameEvent(
      session_id,
      "narration",
      encodeNarrationMessage(recoveredOpening.narration, recoveredOpening.choices),
    )
    await persistOpeningCompletion(session_id)
    streamOpts?.onNarrationReady?.()
    if (aiUnconfigured) {
      await addGameEvent(
        session_id,
        "system",
        "The Dungeon Master isn't connected yet. Set XAI_API_KEY and restart the server. You can read this opening, but the DM can't answer until then.",
      )
    }
  } catch (err) {
    await deleteEmptyNarrationEvents(session_id)
    const msg = err instanceof Error ? err.message : String(err)
    if (msg === STORY_INIT_FAILED || msg === AI_NOT_CONFIGURED) throw err
    if (msg === "STORY_INIT_STALE_LOCK_CLEARED" && initAttempt < MAX_INIT_ATTEMPTS) {
      return ensureGameStoryInitialized(session_id, streamOpts, initAttempt + 1)
    }
    logger.error("story_init_failed", { sessionId: session_id, err: msg })
    throw new Error(STORY_INIT_FAILED)
  } finally {
    if (lockHeld) {
      await db.delete(gameEvents).where(eq(gameEvents.id, lockId)).catch(() => {})
    }
    await clearAllStoryInitLocks(session_id)
  }
}

// Hold the session lock only for the claim and final insert, never for model I/O.
async function lockedCheck(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], sessionId: string) {
  const [session] = await tx.select({ status: gameSessions.status, turn: gameSessions.current_turn_player_id,
    memory: gameSessions.story_memory }).from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
  if (!session || session.status !== "playing") throw new Error("NO_PENDING_ROLL")
  const rows = await tx.select().from(gameEvents).where(and(
    eq(gameEvents.session_id, sessionId),
    inArray(gameEvents.event_type, ["narration", "player_action", "dice_roll"]),
  )).orderBy(desc(gameEvents.created_at), desc(gameEvents.id)).limit(2)
  return { session, turn: rollTurn(rows.reverse()) }
}

function throwCheck(request: NonNullable<ReturnType<typeof parseRollRequest>>): DiceRoll {
  const advantage = request.advantage === true && request.disadvantage !== true
  const disadvantage = request.disadvantage === true && request.advantage !== true
  const rollResult = rollDiceRoll({
    expression: request.dice,
    rollType: "generic",
    advantage,
    disadvantage,
  })
  const keptDice = rollResult.dice.filter((d) => !d.dropped)
  const keptDie = rollResult.dice.find((d) => !d.dropped) ?? rollResult.dice[0]
  const rawDie = keptDie?.value ?? rollResult.total
  const isSingleKept = keptDice.length <= 1
  const total = isSingleKept ? rawDie + request.modifier : rollResult.total + request.modifier
  const results = keptDice.map((d) => d.value)
  const dropped = rollResult.dice.filter((d) => d.dropped).map((d) => d.value)
  const dc = request.dc
  const success = dc !== undefined ? total >= dc : undefined

  const rollData: DiceRoll = {
    dice: request.dice,
    results,
    modifier: request.modifier,
    total,
    purpose: request.purpose,
    success,
    dc,
    ...(advantage ? { advantage: true } : {}),
    ...(disadvantage ? { disadvantage: true } : {}),
    ...(dropped.length > 0 ? { dropped } : {}),
  }
  return rollData
}

export async function resolvePendingRoll(
  session_id: string,
  opts?: {
    requestId?: string
    onDelta?: (text: string) => void
    onNarrationReady?: () => void
    onStreamReset?: () => void
    onRollResolved?: (roll: DiceRoll) => void
  },
): Promise<DiceRoll> {
  const { id: userId } = await requireSignedInAccount()
  const [player] = await db.select().from(players)
    .where(and(eq(players.session_id, session_id), eq(players.user_id, userId)))
  if (!player) throw new Error("You are not a player in this game session")

  const { request, claim, rollData, resumed } = await db.transaction(async tx => {
    const { session, turn } = await lockedCheck(tx, session_id)
    if (!turn || (opts?.requestId && turn.requestId !== opts.requestId)) throw new Error("NO_PENDING_ROLL")
    if (session.turn && session.turn !== player.id) throw new Error("NOT_YOUR_TURN")
    if (isKicked(parsePartyGate(session.memory?.partyGate), userId)) throw new Error("PARTY_KICKED")
    const { saved, request, requestId } = turn
    if (saved && saved.player !== player.id) throw new Error("NOT_YOUR_TURN")
    if (saved?.data.expires && saved.data.expires > Date.now()) throw new Error("ROLL_IN_PROGRESS")
    const claim = { id: saved?.id ?? randomUUID(), requestId, attempt: randomUUID() }
    // Freeze the original dice and retry only the unanswered narration. A
    // terminated stream can be reclaimed after the route's 60s maximum.
    const rollData: DiceRoll = saved?.data ?? throwCheck(request)
    const data: SavedCheck = { ...rollData, requestId, attempt: claim.attempt, expires: Date.now() + 65000 }
    if (saved) {
      await tx.update(gameEvents).set({ dice_data: data }).where(eq(gameEvents.id, saved.id))
    } else {
      await tx.insert(gameEvents).values({ id: claim.id, session_id, event_type: "dice_roll",
        message: formatPlainDiceSummary(rollData), player_id: player.id, dice_data: data })
    }
    return { request, claim, rollData, resumed: !!saved }
  })
  try {
    if (!resumed) opts?.onRollResolved?.(rollData)
    const { dc, total, success } = rollData
    const rawDie = rollData.results[0]!
    const followUp = {
      claim,
      trustedDiceResult: true,
      diceOutcome: {
        purpose: request.purpose,
        total: rollData.total,
        dc: rollData.dc,
        success: rollData.success,
      },
      onDelta: opts?.onDelta,
      onNarrationReady: opts?.onNarrationReady,
      onStreamReset: opts?.onStreamReset,
    }
    // Re-check dying state from the database (the narration could be stale).
    const [freshPlayer] = await db.select().from(players).where(eq(players.id, player.id))
    const isDeathSave = /death\s*sav/i.test(request.purpose) && (freshPlayer?.is_dying ?? false)
    if (isDeathSave && !resumed) {
      const [sessionRow] = await db
        .select({ story_memory: gameSessions.story_memory })
        .from(gameSessions)
        .where(eq(gameSessions.id, session_id))
        .limit(1)
      const rollMemory = campaignMemoryFromSession(sessionRow ?? { story_memory: null })
    // Apply the death save authoritatively. Nat 20: back on your feet with
    // 1 HP (RAW). Nat 1: two failures. Otherwise DC 10.
      let dmNote: string
      if (rawDie === 20 && request.sides === 20) {
        await db.update(players)
          .set({
            is_dying: false,
            hit_points: 1,
            death_save_successes: 0,
            death_save_failures: 0,
            updated_at: new Date(),
          })
          .where(eq(players.id, player.id))
        await addGameEvent(session_id, "system", `**Natural 20! ${player.character_name} surges back to consciousness with 1 HP!**`)
        dmNote = "NATURAL 20 — the character regains 1 HP and is conscious again."
      } else {
        const result = rawDie === 1 ? "failure" : total >= (dc ?? 10) ? "success" : "failure"
        const count = rawDie === 1 ? 2 : 1
        const outcome = await applyDeathSave(player.id, result as "success" | "failure", count as 1 | 2, {
          mode: parseDifficultyMode(rollMemory.player.difficulty),
          rescuesUsed: rollMemory.player.rescuesUsed ?? 0,
        })
        if (outcome) {
          await addGameEvent(session_id, "system", outcome.message)
          if (outcome.rescuesUsed !== undefined) {
            await persistPlayerRescuesUsed(session_id, outcome.rescuesUsed)
          }
          dmNote = outcome.message.replace(/\*\*/g, "")
        } else {
          dmNote = "The character is no longer dying."
        }
      }
      // Content mode is read from the session inside processPlayerAction.
      await processPlayerAction(
        session_id,
        `[DICE ROLL RESULT] Death saving throw: rolled ${rawDie} on d20. ${dmNote} (State already applied — do NOT emit DEATH_SAVE, HEAL, or DAMAGE tags for this save.) Continue the story.`,
        true,
        { ...followUp, suppressDeathSaveTags: true },
      )
    } else {
      const death = /death\s*sav/i.test(request.purpose) && resumed
      const outcome = success === undefined ? "" : success ? "SUCCESS" : "FAILURE"
      const state = death ? "Use current saved health. Do not apply this death save again or emit HEAL, DAMAGE or DEATH_SAVE tags." : ""
      await processPlayerAction(session_id,
        `[DICE ROLL RESULT] ${request.purpose}: ${request.dice}, total ${total}${dc !== undefined ? " vs DC " + dc : ""}. ${outcome} ${state}`,
        true, { ...followUp, suppressDeathSaveTags: death })
    }
  } catch (error) {
    // Release only our own lease. Never clear a newer retry or replay a save.
    const released = releaseSavedCheck(
      { ...rollData, requestId: claim.requestId, attempt: claim.attempt },
      claim,
    )
    await db.update(gameEvents).set({ dice_data: released })
      .where(and(eq(gameEvents.id, claim.id), sqlOp`${gameEvents.dice_data}->>'attempt' = ${claim.attempt}`))
      .catch(() => {})
    const closed = await persistDiceFallbackIfClaimed(session_id, player.id, claim, {
      purpose: request.purpose,
      total: rollData.total,
      dc: rollData.dc,
      success: rollData.success,
    }).catch(() => false)
    if (closed) {
      opts?.onNarrationReady?.()
      revalidatePath(`/game/${session_id}`)
      return rollData
    }
    throw error
  }
  revalidatePath(`/game/${session_id}`)
  return rollData
}
