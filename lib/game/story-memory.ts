import { readCourtRecord, type CourtRecord } from "./court-record"
import { courtLetter } from "@/lib/game/court-letter"
import { readTide, tideSummary, type TideSave } from "@/lib/game/tideglass"
import { initialNpcStates, npcDefinitionById } from "@/lib/world/npc-cast"
import type { LoveInterestPreference } from "@/lib/game/character-meta"
import { parseMatureCraft, type MatureCraft } from "@/lib/ai/content-mode"
import type { CustomCompanion } from "@/lib/game/appearance"
import { COMPANION_ARCHETYPE_LABELS, COMPANION_ARCHETYPE_VOICES } from "@/lib/game/appearance"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { parseDifficultyMode } from "@/lib/game/difficulty"
import type { RelationshipJournalEntry } from "@/lib/game/relationship-arcs"
import { parsePartyGate, type PartyGateState } from "@/lib/game/party-gate"
import { sanitizeTurnSnapshot, type TurnSnapshot } from "@/lib/game/turn-snapshot"
import { parseBookmarks, type StoryBookmark } from "@/lib/game/story-bookmarks"
import { parseArchivedAt } from "@/lib/game/campaign-library"
import { parseCustomWorld, type CustomWorldSeed } from "@/lib/game/custom-world"
import { parsePacingNote } from "@/lib/game/pacing-note"
import { parsePinnedFacts, type PinnedFact } from "@/lib/game/pinned-facts"
import { parseDmLength, type DmLength } from "@/lib/game/dm-length"
import { parsePlayerNotes } from "@/lib/game/player-notes"
import { parseTurnReactions, type TurnReactions } from "@/lib/game/turn-reactions"
import { lookupItem } from "@/lib/content/items"
import { lookupPower } from "@/lib/content/powers"
import { lookupQuest, QUESTS } from "@/lib/content/quests"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import type { CanonFields } from "@/lib/game/canon/types"
import { bondDefaultsFromRaw } from "@/lib/game/bonds/defaults"
import { buildBondPromptContext } from "@/lib/game/bonds/prompt-context"
import {
  affinityWord,
  stageLabel,
  tensionWord,
  trustWord,
} from "@/lib/game/bonds/meter-words"
import type { NpcBondFields, RomanceStage } from "@/lib/game/bonds/types"
import { questPromptContext } from "@/lib/game/quests/prompt-context"

export { questPromptContext }

export interface StoryMemoryThread {
  id: string
  title: string
  stakes: string
  status: "open" | "resolved"
}

export interface StoryMemoryQuestObjective {
  id: string
  text: string
  done: boolean
}

export interface StoryMemoryQuest {
  id: string
  title: string
  kind: "main" | "side"
  objectives: StoryMemoryQuestObjective[]
  reward: string
  status: "active" | "complete" | "available"
}

export interface StoryMemoryCompanion extends NpcBondFields {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  romanceable: boolean
  trust?: number
  tension?: number
  boundaries?: string
  primary?: boolean
  voice?: string
  traits?: string[]
}

export interface StoryMemoryNpc extends NpcBondFields {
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
  trust?: number
  tension?: number
  boundaries?: string
  primary?: boolean
  traits?: string[]
}

export interface StoryPromise {
  id: string
  who: string
  text: string
  status: "open" | "kept" | "broken"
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
  /** Engine overrides for [MOVE: npc | location] tags. */
  npcLocationOverrides?: Record<string, string>
  clock?: { day: number; time: string }
  lastClockAdvanceTurn?: number
  threads: StoryMemoryThread[]
  quests: StoryMemoryQuest[]
  companions: StoryMemoryCompanion[]
  npcs: StoryMemoryNpc[]
  facts: string[]
  places: string[]
  scene: StoryMemoryScene
  hook?: CampaignHook
  /** Allowlisted id from STARTER_SCENARIOS. Absent on Hollow Crown campaigns. */
  starterScenarioId?: string
  tideglass?: TideSave
  courtRecord?: CourtRecord
  recentOpeners: string[]
  promises?: StoryPromise[]
  secrets?: string[]
  lookVibe?: string
  avoidPhrases?: string[]
  journal?: RelationshipJournalEntry[]
  player: {
    pronouns: string
    loveInterest: LoveInterestPreference
    craft?: MatureCraft
    difficulty?: DifficultyMode
    rescuesUsed?: number
  }
  partyGate?: PartyGateState
  lastTurn?: TurnSnapshot
  bookmarks?: StoryBookmark[]
  /** ISO timestamp. Absent means the campaign is in the active library. */
  archivedAt?: string
  /** Player-built world seed. Absent when using STARTER_SCENARIOS or Hollow Crown default. */
  customWorld?: CustomWorldSeed
  /** Player pacing preference. Absent when unset. */
  pacingNote?: string
  /** Player-pinned canon. Absent when the owner has not pinned a fact. */
  pinnedFacts?: PinnedFact[]
  /** Owner narration length preset. Absent means balanced in prompts. */
  dmLength?: DmLength
  /** Owner scratchpad. Never sent to the narrator. Absent when empty. */
  playerNotes?: string
  /** Owner marks on narration event ids. Absent when none are set. Omitted for seated players. */
  turnReactions?: TurnReactions
  lastChoice?: { stake: "risk" | "heart" | "wit"; text: string }
  heldItemIds?: string[]
  knownPowerIds?: string[]
  activeQuestId?: string
  doneObjectiveIds?: string[]
  /** Journal track pin. Persisted on story_memory JSON; no schema migration. */
  trackedQuestId?: string
  /** Stream O — canon state v2 (persisted in jsonb, no migration). */
  canonVersion?: CanonFields["canonVersion"]
  heroine?: CanonFields["heroine"]
  world?: CanonFields["world"]
  canonFacts?: CanonFields["canonFacts"]
  rollingSummary?: CanonFields["rollingSummary"]
}

export type StoryStartRegion = "harbor" | "rivervale"

const HARBOR_START_QUEST_ID = "q_harbor_names_that_fade"
const HARBOR_START_PLACE = "Harbor Docks"
const HARBOR_START_SUMMARY =
  "Twelve names fade from the ferry list as you sign it. Trace the forged wax to Maren Manor, learn who really used Lord Cael Maren's seal, and survive Harbor Bailiff Vane."

function startSeed(start: StoryStartRegion): Pick<StoryMemory, "threads" | "quests" | "places" | "scene"> {
  if (start === "harbor") {
    return {
      threads: [
        {
          id: HARBOR_START_QUEST_ID,
          title: "The Names That Fade",
          stakes: HARBOR_START_SUMMARY,
          status: "open",
        },
      ],
      quests: [
        {
          id: HARBOR_START_QUEST_ID,
          title: "The Names That Fade",
          kind: "main",
          objectives: [
            {
              id: "sign_list",
              text: "Sign the ferry list at the pier and see twelve names fade beneath your ink.",
              done: false,
            },
          ],
          reward: "Hollow Crown signet; the Crown's standing toward you changes with your answer.",
          status: "active",
        },
      ],
      places: [HARBOR_START_PLACE],
      scene: {
        where: HARBOR_START_PLACE,
        present: [],
        timeOfDay: "dusk",
        tension: 2,
        beat: "rising",
      },
    }
  }
  return {
    threads: [
      {
        id: "hollow_crown",
        title: "The Hollow Crown",
        stakes: "Eldoria's past is being erased; the Marches are ready to march.",
        status: "open",
      },
    ],
    quests: [
      {
        id: "main_hollow_crown",
        title: "Uncover the Hollow Crown",
        kind: "main",
        objectives: [
          { id: "arrive", text: "Learn why names are vanishing in Rivervale", done: false },
          { id: "ally", text: "Earn the trust of someone who knows the truth", done: false },
        ],
        reward: "The realm's gratitude — and secrets worth keeping",
        status: "active",
      },
    ],
    places: ["Rivervale"],
    scene: {
      where: "Rivervale",
      present: [],
      timeOfDay: "dusk",
      tension: 2,
      beat: "rising",
    },
  }
}

export function createEmptyStoryMemory(input: {
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
  pacingNote?: string
  start?: StoryStartRegion
}): StoryMemory {
  const seed = startSeed(input.start === "harbor" ? "harbor" : "rivervale")
  const memory: StoryMemory = {
    version: 1,
    threads: seed.threads,
    quests: seed.quests,
    companions: [
      {
        id: "companion_wolf",
        name: "Ashfang",
        role: "Loyal war wolf",
        recruited: false,
        affection: 0,
        romanceable: false,
        voice: "low growl, loyal, few words",
        traits: ["pack-loyal", "scent-first", "hates fire"],
        trust: 0,
        tension: 0,
      },
      {
        id: "companion_squire",
        name: "Miri Vale",
        role: "Brave squire",
        recruited: false,
        affection: 1,
        romanceable: true,
        voice: "bright, earnest, rushes the last word",
        traits: ["brave", "hero-worship", "keeps a dented tin whistle"],
        trust: 1,
        tension: 0,
      },
    ],
    npcs: initialNpcStates(),
    facts: [],
    places: seed.places,
    scene: seed.scene,
    recentOpeners: [],
    promises: [],
    secrets: [],
    avoidPhrases: [],
    lookVibe: input.lookVibe,
    player: {
      pronouns: input.pronouns,
      loveInterest: input.loveInterest,
    },
  }
  if (input.pacingNote?.trim()) {
    memory.pacingNote = input.pacingNote.trim()
  }

  if (input.companion?.source === "canon" && input.companion.canonId) {
    const def = npcDefinitionById(input.companion.canonId)
    if (def) {
      memory.npcs = memory.npcs.map((n) =>
        n.id === input.companion!.canonId
          ? { ...n, primary: true, affection: Math.max(n.affection, 1) }
          : n,
      )
    }
  } else if (input.companion?.source === "custom" && input.companion.name) {
    const arch = input.companion.archetype
      ? COMPANION_ARCHETYPE_LABELS[input.companion.archetype]
      : "Companion"
    const archId = input.companion.archetype
    const voice =
      archId && COMPANION_ARCHETYPE_VOICES[archId]
        ? COMPANION_ARCHETYPE_VOICES[archId]
        : "steady, close, a voice only you know"
    const traitBits = [
      arch,
      input.companion.vibe ? input.companion.vibe : "",
    ].filter(Boolean)
    memory.companions = [
      ...memory.companions,
      {
        id: "companion_custom",
        name: input.companion.name,
        role: arch,
        recruited: true,
        affection: 1,
        trust: 0,
        tension: 0,
        boundaries: "",
        romanceable: true,
        primary: true,
        voice,
        traits: traitBits.slice(0, 4),
      },
    ]
  }

  return memory
}

/** Keep a Harbor tide start on The Names That Fade and Harbor Docks after scenario setup. */
export function applyHarborCampaignStart(memory: StoryMemory): StoryMemory {
  const harbor = createEmptyStoryMemory({
    pronouns: memory.player.pronouns,
    loveInterest: memory.player.loveInterest,
    start: "harbor",
  })
  return {
    ...memory,
    threads: harbor.threads,
    quests: harbor.quests,
    places: harbor.places,
    scene: { ...memory.scene, where: harbor.scene.where },
  }
}

const JOURNAL_KINDS = new Set(["loyalty", "jealousy", "rivalry", "confession"])

function sanitizeTraits(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  return raw
    .filter((t) => typeof t === "string")
    .map((t) => t.slice(0, 40))
    .slice(0, 4)
}

function applyBondDefaults<T extends StoryMemoryNpc | StoryMemoryCompanion>(row: T): T {
  const bond = bondDefaultsFromRaw(row)
  return {
    ...row,
    stage: row.stage ?? bond.stage,
    stageTurn: row.stageTurn ?? bond.stageTurn,
    giftsReceived: row.giftsReceived ?? bond.giftsReceived,
    memory: row.memory ?? bond.memory,
    milestoneScenesSeen: row.milestoneScenesSeen ?? bond.milestoneScenesSeen,
    affinityFromGifts: row.affinityFromGifts ?? bond.affinityFromGifts,
    ...(bond.lastGiftDay !== undefined ? { lastGiftDay: bond.lastGiftDay } : {}),
    ...(bond.lastGiftTurn !== undefined ? { lastGiftTurn: bond.lastGiftTurn } : {}),
    ...(bond.metTurns !== undefined ? { metTurns: bond.metTurns } : {}),
    ...(bond.romanceDeclined ? { romanceDeclined: true } : {}),
  }
}

function sanitizeCompanionRow(c: StoryMemoryCompanion): StoryMemoryCompanion | null {
  if (!c || typeof c !== "object") return null
  return applyBondDefaults({
    ...c,
    voice: typeof c.voice === "string" ? c.voice.slice(0, 80) : c.voice,
    traits: sanitizeTraits(c.traits),
  })
}

function sanitizeNpcRow(n: StoryMemoryNpc): StoryMemoryNpc | null {
  if (!n || typeof n !== "object") return null
  return applyBondDefaults({
    ...n,
    traits: sanitizeTraits(n.traits),
  })
}

const LIBRARY_ID = /^[a-z0-9_]+$/

function parseLibraryIdList(
  raw: unknown,
  cap: number,
  valid: (id: string) => boolean,
): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: string[] = []
  for (const entry of raw) {
    if (typeof entry !== "string" || !LIBRARY_ID.test(entry)) continue
    if (!valid(entry)) continue
    if (out.includes(entry)) continue
    out.push(entry)
    if (out.length >= cap) break
  }
  return out.length > 0 ? out : undefined
}

function parseActiveQuestId(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !LIBRARY_ID.test(raw)) return undefined
  return lookupQuest(raw) ? raw : undefined
}

function parseJournal(raw: unknown): RelationshipJournalEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: RelationshipJournalEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const e = item as RelationshipJournalEntry
    if (typeof e.id !== "string" || typeof e.subjectId !== "string") continue
    if (typeof e.subjectName !== "string" || typeof e.title !== "string") continue
    if (typeof e.memory !== "string" || typeof e.cue !== "string") continue
    if (!JOURNAL_KINDS.has(e.kind)) continue
    out.push({
      id: e.id,
      subjectId: e.subjectId,
      subjectName: e.subjectName,
      kind: e.kind,
      title: e.title,
      memory: e.memory,
      cue: e.cue,
      consumed: Boolean(e.consumed),
    })
  }
  return out.length > 0 ? out.slice(-24) : undefined
}

export function parseStoryMemory(raw: unknown): StoryMemory | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as StoryMemory
  if (o.version !== 1 || !Array.isArray(o.npcs)) return null
  const starterRaw = (o as { starterScenarioId?: unknown }).starterScenarioId
  const starterScenarioId =
    typeof starterRaw === "string" && /^[a-z0-9-]{1,40}$/.test(starterRaw) ? starterRaw : undefined
  const tideglass = starterScenarioId === "sunken-court" ? readTide(o.tideglass) : undefined
  const pronouns =
    typeof o.player?.pronouns === "string" && o.player.pronouns.trim()
      ? o.player.pronouns
      : "they/them"
  const empty = createEmptyStoryMemory({
    pronouns,
    loveInterest: o.player?.loveInterest ?? "anyone",
    start: starterScenarioId === "sunken-court" || tideglass ? "harbor" : "rivervale",
  })
  const playerCraft = parseMatureCraft(o.player?.craft)
  const rawPlayer = o.player as StoryMemory["player"] | undefined
  const difficulty =
    rawPlayer && "difficulty" in rawPlayer
      ? parseDifficultyMode(rawPlayer.difficulty)
      : undefined
  let rescuesUsed: number | undefined
  if (rawPlayer && typeof rawPlayer.rescuesUsed === "number" && Number.isInteger(rawPlayer.rescuesUsed)) {
    rescuesUsed = Math.min(99, Math.max(0, rawPlayer.rescuesUsed))
  }
  const companions = Array.isArray(o.companions)
    ? o.companions
        .map((c) => sanitizeCompanionRow(c))
        .filter((c): c is StoryMemoryCompanion => c !== null)
    : empty.companions
  const npcs = Array.isArray(o.npcs)
    ? o.npcs.map((n) => sanitizeNpcRow(n)).filter((n): n is StoryMemoryNpc => n !== null)
    : empty.npcs
  const journal = parseJournal(o.journal)
  const partyGate = parsePartyGate((o as { partyGate?: unknown }).partyGate)
  const lastTurn = sanitizeTurnSnapshot((o as { lastTurn?: unknown }).lastTurn)
  const courtRecord = readCourtRecord(o.courtRecord, tideglass)
  const parsedBookmarks = parseBookmarks((o as { bookmarks?: unknown }).bookmarks)
  const archivedAt = parseArchivedAt((o as { archivedAt?: unknown }).archivedAt)
  const pacingNote = parsePacingNote((o as { pacingNote?: unknown }).pacingNote)
  const parsedPins = parsePinnedFacts((o as { pinnedFacts?: unknown }).pinnedFacts)
  const dmLength = parseDmLength((o as { dmLength?: unknown }).dmLength)
  const playerNotes = parsePlayerNotes((o as { playerNotes?: unknown }).playerNotes)
  const turnReactions = parseTurnReactions((o as { turnReactions?: unknown }).turnReactions)
  const lastChoiceRaw = (o as { lastChoice?: unknown }).lastChoice
  let lastChoice: StoryMemory["lastChoice"]
  if (
    lastChoiceRaw &&
    typeof lastChoiceRaw === "object" &&
    "stake" in lastChoiceRaw &&
    "text" in lastChoiceRaw
  ) {
    const stake = (lastChoiceRaw as { stake: unknown }).stake
    const text = (lastChoiceRaw as { text: unknown }).text
    if (
      (stake === "risk" || stake === "heart" || stake === "wit") &&
      typeof text === "string" &&
      text.trim().length > 0 &&
      text.length < 200
    ) {
      lastChoice = { stake, text: text.trim() }
    }
  }
  const resolvedWorld = parseCustomWorld((o as { customWorld?: unknown }).customWorld)
  const persistedWorld = resolvedWorld
    ? {
        settingId: resolvedWorld.settingId,
        companionId: resolvedWorld.companionId,
        ...(resolvedWorld.premise ? { premise: resolvedWorld.premise } : {}),
      }
    : undefined
  const heldItemIds = parseLibraryIdList((o as { heldItemIds?: unknown }).heldItemIds, 24, (id) =>
    Boolean(lookupItem(id)),
  )
  const knownPowerIds = parseLibraryIdList((o as { knownPowerIds?: unknown }).knownPowerIds, 12, (id) =>
    Boolean(lookupPower(id)),
  )
  const activeQuestId = parseActiveQuestId((o as { activeQuestId?: unknown }).activeQuestId)
  const trackedQuestIdRaw = (o as { trackedQuestId?: unknown }).trackedQuestId
  const trackedQuestId =
    typeof trackedQuestIdRaw === "string" && trackedQuestIdRaw.trim()
      ? trackedQuestIdRaw.trim().slice(0, 80)
      : undefined
  const doneObjectiveIds = parseLibraryIdList(
    (o as { doneObjectiveIds?: unknown }).doneObjectiveIds,
    24,
    (id) => QUESTS.some((q) => q.objectives.some((obj) => obj.id === id)),
  )

  const {
    tideglass: _omitTide,
    courtRecord: _omitCourt,
    starterScenarioId: _omitStarter,
    bookmarks: _omitBookmarks,
    archivedAt: _omitArchived,
    customWorld: _omitCustom,
    pacingNote: _omitPacing,
    pinnedFacts: _omitPins,
    dmLength: _omitLength,
    playerNotes: _omitNotes,
    turnReactions: _omitReactions,
    lastChoice: _omitLastChoice,
    heldItemIds: _omitHeld,
    knownPowerIds: _omitPowers,
    activeQuestId: _omitQuest,
    doneObjectiveIds: _omitDone,
    trackedQuestId: _omitTracked,
    ...oRest
  } = o as StoryMemory & {
    starterScenarioId?: string
    bookmarks?: unknown
    archivedAt?: unknown
    customWorld?: unknown
    pacingNote?: unknown
    pinnedFacts?: unknown
    dmLength?: unknown
    playerNotes?: unknown
    turnReactions?: unknown
    lastChoice?: unknown
    heldItemIds?: unknown
    knownPowerIds?: unknown
    activeQuestId?: unknown
    doneObjectiveIds?: unknown
    trackedQuestId?: unknown
  }
  const merged: StoryMemory = {
    ...empty,
    ...oRest,
    lastTurn,
    quests: Array.isArray(o.quests) && o.quests.length > 0 ? o.quests : empty.quests,
    companions,
    npcs,
    journal,
    recentOpeners: Array.isArray(o.recentOpeners) ? o.recentOpeners : [],
    promises: Array.isArray(o.promises) ? o.promises.slice(0, 12) : empty.promises,
    secrets: Array.isArray(o.secrets) ? o.secrets.slice(0, 12) : empty.secrets,
    avoidPhrases: Array.isArray(o.avoidPhrases) ? o.avoidPhrases.slice(0, 12) : [],
    lookVibe: typeof o.lookVibe === "string" ? o.lookVibe.slice(0, 400) : o.lookVibe,
    player: {
      pronouns:
        typeof o.player?.pronouns === "string" && o.player.pronouns.trim()
          ? o.player.pronouns
          : empty.player.pronouns,
      loveInterest: o.player?.loveInterest ?? empty.player.loveInterest,
      ...(playerCraft ? { craft: playerCraft } : {}),
      ...(difficulty !== undefined ? { difficulty } : {}),
      ...(rescuesUsed !== undefined ? { rescuesUsed } : {}),
    },
    ...(partyGate.kickedUserIds.length > 0 ? { partyGate } : {}),
    ...(starterScenarioId ? { starterScenarioId } : {}),
    ...(tideglass ? { tideglass } : {}),
    ...(courtRecord ? { courtRecord } : {}),
    ...(parsedBookmarks ? { bookmarks: parsedBookmarks } : {}),
    ...(archivedAt ? { archivedAt } : {}),
    ...(persistedWorld ? { customWorld: persistedWorld } : {}),
    ...(pacingNote ? { pacingNote } : {}),
    ...(parsedPins ? { pinnedFacts: parsedPins } : {}),
    ...(dmLength ? { dmLength } : {}),
    ...(playerNotes ? { playerNotes } : {}),
    ...(turnReactions ? { turnReactions } : {}),
    ...(lastChoice ? { lastChoice } : {}),
    ...(heldItemIds ? { heldItemIds } : {}),
    ...(knownPowerIds ? { knownPowerIds } : {}),
    ...(activeQuestId ? { activeQuestId } : {}),
    ...(doneObjectiveIds ? { doneObjectiveIds } : {}),
    ...(trackedQuestId ? { trackedQuestId } : {}),
    ...(o.canonVersion === 2 ? { canonVersion: 2 as const } : {}),
    ...(o.heroine ? { heroine: o.heroine } : {}),
    ...(o.world ? { world: o.world } : {}),
    ...(Array.isArray(o.canonFacts) ? { canonFacts: o.canonFacts } : {}),
    ...(o.rollingSummary ? { rollingSummary: o.rollingSummary } : {}),
  }
  return hydrateCanonFields(merged)
}

/** Bond word for codex UI — affection number stays out of the label. */
export function bondWordForAffection(affection: number): "Strangers" | "Warm" | "Close" | "Devoted" {
  if (affection >= 8) return "Devoted"
  if (affection >= 5) return "Close"
  if (affection >= 2) return "Warm"
  return "Strangers"
}

function bondLine(
  name: string,
  affection: number,
  trust: number | undefined,
  tension: number | undefined,
  stage?: RomanceStage,
  romanceDeclined?: boolean,
): string {
  const stageWord = stageLabel(stage ?? "stranger", romanceDeclined)
  const affWord = affinityWord(affection)
  const trustVal = trust ?? 0
  const tensionVal = tension ?? 0
  return `${name} — ${stageWord}; Affinity ${affWord}; Trust ${trustWord(trustVal)}; Tension ${tensionWord(tensionVal)}`
}

function presentNpcIdsFromScene(memory: StoryMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) ids.push(byName.id)
    const comp = memory.companions.find((c) => c.id === token || c.name === token)
    if (comp) ids.push(comp.id)
  }
  return ids
}

export function compactMemoryForPrompt(memory: StoryMemory, budgetChars?: number): string {
  const look = memory.lookVibe?.trim() || "(unset)"

  const bondCompanions = memory.companions
    .filter((c) => c.recruited || c.primary)
    .map((c) =>
      `- ${bondLine(c.name, c.affection, c.trust, c.tension, c.stage ?? "stranger", c.romanceDeclined)}`,
    )
  const bondNpcs = memory.npcs
    .filter((n) => n.primary || n.affection >= 2)
    .map((n) =>
      `- ${bondLine(n.name, n.affection, n.trust, n.tension, n.stage ?? "stranger", n.romanceDeclined)}`,
    )
  const presentBondCtx = buildBondPromptContext(
    { npcs: memory.npcs, companions: memory.companions, scene: memory.scene },
    presentNpcIdsFromScene(memory),
    600,
  )
  const bondsBlock =
    [presentBondCtx, ...bondCompanions, ...bondNpcs].filter(Boolean).join("\n") || "(none yet)"

  const openPromises = (memory.promises ?? []).filter((p) => p.status === "open").slice(0, 6)
  const promiseLines = openPromises.map((p) => `- ${p.who}: ${p.text}`).join("\n")
  const secretLines = (memory.secrets ?? []).slice(0, 6).map((s) => `- ${s}`).join("\n")
  const promisesSecrets = [promiseLines, secretLines].filter(Boolean).join("\n") || "(none)"

  const threads = memory.threads
    .filter((t) => t.status === "open")
    .map((t) => `- ${t.title}: ${t.stakes}`)
    .join("\n")
  const quests = memory.quests
    .filter((q) => q.status === "active")
    .map((q) => {
      const obj = q.objectives.map((o) => `  ${o.done ? "✓" : "○"} ${o.text}`).join("\n")
      return `- [${q.kind}] ${q.title}\n${obj}`
    })
    .join("\n")
  const threadsQuests = [threads ? `Open threads:\n${threads}` : "", quests ? `Active quests:\n${quests}` : ""]
    .filter(Boolean)
    .join("\n")

  const places = memory.places.slice(-8).join(", ") || "Rivervale"
  const facts = memory.facts.slice(-12).map((f) => `- ${f}`).join("\n")
  const placesFacts = `Places: ${places}\n${facts ? `Facts:\n${facts}` : "Facts: (none)"}`

  const sceneLine = `Scene: ${memory.scene.where} (${memory.scene.timeOfDay}, tension ${memory.scene.tension}/5, ${memory.scene.beat}). Present: ${memory.scene.present.join(", ") || "unknown"}.`
  const world = parseCustomWorld(memory.customWorld)
  const letter = (!memory.courtRecord || memory.courtRecord.stage === "invited") &&
    memory.tideglass && courtLetter(memory.tideglass)
  const worldBlock = world
    ? `### World seed\n${world.settingLabel}. Companion: ${world.companionLabel}. ${world.premise ?? ""}`.trim()
    : ""

  let npcCount = 12
  const build = (): string => {
    const npcLines = memory.npcs
      .slice(0, npcCount)
      .map(
        (n) =>
          `- ${n.name} (${n.voice}): ${n.disposition}, affection ${n.affection}, wants "${n.want}", last at ${n.lastSeen}`,
      )
      .join("\n")
    const avoid =
      (memory.avoidPhrases?.length ?? 0) > 0
        ? `\nDo NOT use: ${memory.avoidPhrases!.join("; ")}`
        : ""
    const openers =
      memory.recentOpeners.length > 0
        ? `\nDo NOT reuse these recent opening lines:\n${memory.recentOpeners.map((l) => `• ${l}`).join("\n")}`
        : ""
    return `## STORY MEMORY
### Character look
${look}
${memory.tideglass ? tideSummary(memory.tideglass) + "\n" : ""}${letter ? `Letter from ${letter.name}: ${letter.question} The player decides whether to reply.\n` : ""}${worldBlock ? `${worldBlock}\n` : ""}### Companions & bonds
${bondsBlock}
### Promises & secrets
${promisesSecrets}
### Open threads
${threadsQuests || threads || "(none)"}
### Places & facts
${placesFacts}
### Scene
${sceneLine}
### NPCs
${npcLines || "(none)"}
Player identity: pronouns ${memory.player.pronouns}; romance preference: ${memory.player.loveInterest}.${avoid}${openers}`
  }

  let text = build()
  if (budgetChars === undefined) return text

  while (text.length > budgetChars && npcCount > 2) {
    npcCount -= 2
    text = build()
  }
  if (text.length > budgetChars) {
    text = text.slice(0, Math.max(0, budgetChars - 1)) + "…"
  }
  return text
}

export type BondMilestone = "none" | "warm" | "trust" | "intimacy"

export interface AffectionDelta {
  id: string
  name: string
  kind: "companion" | "npc"
  previous: number
  next: number
  milestone: BondMilestone
}

export function milestoneForScore(score: number): BondMilestone {
  if (score >= 8) return "intimacy"
  if (score >= 5) return "trust"
  if (score >= 2) return "warm"
  return "none"
}

function milestoneCrossed(prev: number, next: number): BondMilestone {
  const prevM = milestoneForScore(prev)
  const nextM = milestoneForScore(next)
  if (next <= prev) return "none"
  if (nextM === "none" || nextM === prevM) return "none"
  return nextM
}

export function diffBonds(prev: StoryMemory, next: StoryMemory): AffectionDelta[] {
  const deltas: AffectionDelta[] = []
  for (const c of next.companions) {
    const was = prev.companions.find((p) => p.id === c.id)
    const previous = was?.affection ?? 0
  if (
      previous !== c.affection ||
      was?.trust !== c.trust ||
      was?.tension !== c.tension
    ) {
      deltas.push({
        id: c.id,
        name: c.name,
        kind: "companion",
        previous,
        next: c.affection,
        milestone: milestoneCrossed(previous, c.affection),
      })
    }
  }
  for (const n of next.npcs) {
    const was = prev.npcs.find((p) => p.id === n.id)
    const previous = was?.affection ?? 0
    if (
      previous !== n.affection ||
      was?.trust !== n.trust ||
      was?.tension !== n.tension
    ) {
      deltas.push({
        id: n.id,
        name: n.name,
        kind: "npc",
        previous,
        next: n.affection,
        milestone: milestoneCrossed(previous, n.affection),
      })
    }
  }
  return deltas
}

export function milestoneCueLines(memory: StoryMemory): string[] {
  const lines: string[] = []
  const candidates = [
    ...memory.companions.filter((c) => c.recruited && c.romanceable),
    ...memory.npcs.filter((n) => n.romanceable),
  ]
  for (const c of candidates) {
    const m = milestoneForScore(c.affection)
    if (m === "none") continue
    lines.push(
      `MILESTONE ${c.name}: ${m}. If they are in the scene, you may offer one beat of banter or a confession. Do not force it.`,
    )
  }
  return lines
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