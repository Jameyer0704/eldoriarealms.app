// PROVISIONAL (Wren, pending Jaden)
// Local prototype of the PROVISIONAL turn-1 main-quest hook and the one-time
// Rivervale -> Harbor Docks hook ferry.
// Spec: evidence-2026-12-26.md §3.1a; text: content/slice-core-loop-beats.md
// "Turn-1 main-quest hook: random start (Sage, Dec 26)". Not wired into the live
// turn loop; the integration owns that wiring. Pure functions over story memory.

import rivervaleLocations from "@/content/eldoria/locations/batch-02-rivervale.json"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import {
  collectPlayerSpawnCandidates,
  resolvePlayableSpawn,
  shippedRegionCatalog,
} from "@/lib/world2d/spawn"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

// PROVISIONAL (Wren, pending Jaden)
export const HOOK_QUEST_ID = "q_names_that_fade"
export const DOCKS = "loc-harbor-docks"
export const LANTERN_BRIDGE = "loc-lantern-bridge"
export const HOOK_SPEAKER_ID = "miri-lark"
/** Persisted key inside story memory. PROVISIONAL (Wren, pending Jaden) */
export const HOOK_STATE_KEY = "provisionalTurn1Hook"
/** G1 flag. PROVISIONAL (Wren, pending Jaden) */
export const G1_FLAG = "chapter_2_complete"
/** Hidden scenes that are never start tiles (spec §3.1a, PROVISIONAL). */
export const HIDDEN_SCENES = ["loc-ysras-cove", "loc-nerissa-reef-shrine", "loc-harbor-vaults"] as const

// ---- Sage's exact text (slice-core-loop-beats.md) ----
// PROVISIONAL (Wren, pending Jaden)
export const REGION_OPENERS = {
  "harbor-estuary": "Salt wind moves through the estuary, and somewhere a ferry bell rings.",
  rivervale: "River mist hangs low over Rivervale, and lantern light swims on the water.",
} as const

export const FERRY_LINE =
  "Ysra Venn's ferry waits below Lantern Bridge. She lifts a hand to you, and the current carries you downriver until the Harbor Docks rise out of the salt haze."

export const FRAMING_LINES = [
  "Footsteps hurry toward you. Miri Lark, the innkeeper of the Lantern & Lark, stops a pace away, cheeks flushed, a folded note damp from the river in her hand.",
  "Miri Lark: \"There you are. I've asked half the river after you.\"",
  "Miri Lark: \"Someone signed my guest book in your hand last night, before you ever came through my door. And down at Lantern Quay, names are fading off the ferry list.\"",
  "Miri holds out the note. The ink has run, but your name is still clear.",
] as const

export type HookChoiceId = "heart" | "wit" | "risk"

export const HOOK_CHOICES: { id: HookChoiceId; tone: HookChoiceId; text: string }[] = [
  { id: "heart", tone: "heart", text: "Take Miri's note and go to the Harbor Docks (loc-harbor-docks)." },
  { id: "wit", tone: "wit", text: "Ask Miri how she knew where to find you." },
  { id: "risk", tone: "risk", text: "Keep the note, but look around here before you decide." },
]

export const WIT_LINES = [
  "Miri Lark: \"A dockhand brought word to the Lark that someone was asking after a new arrival. I didn't like the sound of it, so I came myself.\"",
  "Miri Lark: \"The quay will keep. Come when you're ready.\"",
] as const

export const RISK_LINES = [
  "You tuck the damp note away. Miri waits, then nods.",
  "Miri Lark: \"Fair enough. Look around. I'll be at the Lark if you want the rest of it.\"",
] as const

/** Authored sign-list opening, verbatim from batch-01-harbor.json sign-list scene. */
export const AUTHORED_SIGN_LIST_OPENING =
  "The quill scratches. Under your name, twelve others thin like breath on glass. Ysra's hand tightens on the gangplank rope. From the lantern post, Orren says quietly, \"Someone is paying to make them disappear.\""

export const OFFERED_JOURNAL_LINE = "Go to the Harbor Docks (loc-harbor-docks) and sign the ferry list."

// ---- ids ----
// PROVISIONAL (Wren, pending Jaden)
export function canonLoc(id: string | null | undefined): string {
  return (id ?? "").trim().toLowerCase().replace(/_/g, "-")
}

const RIVERVALE_LOCS = new Set([
  "loc-rivervale",
  "loc-lantern-bridge",
  "loc-lantern-path",
  "loc-rivervale-quays",
  "loc-rivervale-priory",
  "loc-tarnished-flagon",
  "loc-cider-cellar",
  "loc-hesk-orchard",
])

export type HookRegion = "harbor-estuary" | "rivervale"

export function regionForLocation(locationId: string): HookRegion | null {
  const id = canonLoc(locationId)
  if (RIVERVALE_LOCS.has(id) || id.includes("rivervale") || id.includes("lantern-bridge")) return "rivervale"
  if (id.startsWith("loc-") && !id.includes("llerivalen")) return "harbor-estuary"
  return null
}

export type StartKind = "docks" | "harbor-non-docks" | "rivervale" | "outside-pool"

// PROVISIONAL (Leo/Wren, pending Jaden): call 1. Harbor is a single start chunk on the
// Docks and plays the authored opening. The hook covers every non-Docks start, which
// today means Rivervale. "harbor-non-docks" stays only as test coverage (hand-set
// loc-salt-market); no live start reaches it today.
export function classifyStart(locationId: string): StartKind {
  const id = canonLoc(locationId)
  if (id === DOCKS) return "docks"
  if ((HIDDEN_SCENES as readonly string[]).includes(id)) return "outside-pool"
  const region = regionForLocation(id)
  if (region === "rivervale") return "rivervale"
  if (region === "harbor-estuary") return "harbor-non-docks"
  return "outside-pool"
}

// ---- state ----
// PROVISIONAL (Wren, pending Jaden)
export type HookState = {
  v: 1
  startLocationId: string
  startRegion: HookRegion | null
  startKind: StartKind
  tile: { regionId: string; tileX: number; tileY: number } | null
  shown: boolean
  answered: HookChoiceId | null
  questOffered: boolean
  ferryUsed: boolean
  currentLocationId: string
  log: string[]
}

type Mem = Record<string, unknown>

function asMem(memory: unknown): Mem {
  return memory && typeof memory === "object" ? { ...(memory as Mem) } : {}
}

export function readHookState(memory: unknown): HookState | null {
  const raw = asMem(memory)[HOOK_STATE_KEY]
  if (!raw || typeof raw !== "object") return null
  return raw as HookState
}

function writeHookState(memory: unknown, state: HookState): Mem {
  return { ...asMem(memory), [HOOK_STATE_KEY]: state }
}

export function questRow(memory: unknown) {
  return readQuestProgress(memory).find((p) => p.questId === HOOK_QUEST_ID) ?? null
}

/** Runs the shared quest evaluator for one turn at a location and merges its patch. */
function runQuestTurn(memory: Mem, locationId: string, turn: number): Mem {
  const result = evaluateQuestTurn({
    memory,
    turn,
    locationId: canonLoc(locationId).replace(/-/g, "_"),
    presentNpcIds: [],
    storyItemIds: [],
    flags: [],
    questTags: [],
    rumourTags: [],
    beatTags: [],
  })
  return { ...memory, ...(result.memoryPatch as Mem) }
}

function markOffered(memory: Mem, turn: number): Mem {
  const progress = readQuestProgress(memory)
  if (progress.some((p) => p.questId === HOOK_QUEST_ID)) return memory
  return {
    ...memory,
    questProgress: [
      ...progress,
      {
        questId: HOOK_QUEST_ID,
        status: "available",
        currentStepIds: [],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: turn,
      },
    ],
  }
}

// ---- #218 seeded start, kept as built ----
// PROVISIONAL (Wren, pending Jaden)
/** Pool per Leo: Harbor + Rivervale (PROVISIONAL pool). Region pick is seeded from the same seed. */
export const START_REGION_POOL: World2dSliceRegionId[] = ["harbor_estuary", "rivervale"]

export function seededStart(seed: number, regionId?: World2dSliceRegionId) {
  const region = regionId ?? START_REGION_POOL[(seed >>> 0) % START_REGION_POOL.length]!
  const spawn = resolvePlayableSpawn({ sessionId: "hook-proto", regionId: region, seed })
  // PROVISIONAL (Leo/Wren, pending Jaden): every Harbor start is on the Docks.
  const locationId = region === "rivervale" ? LANTERN_BRIDGE : DOCKS
  return { regionId: region, tileX: spawn.tileX, tileY: spawn.tileY, locationId }
}

/** True when a tile is a valid #218 spawn candidate (walkable, clear of NPCs/triggers). */
export function isSpawnCandidate(regionId: World2dSliceRegionId, tileX: number, tileY: number) {
  return collectPlayerSpawnCandidates(shippedRegionCatalog(regionId)).some(
    (c) => c.tileX === tileX && c.tileY === tileY,
  )
}

// ---- turn 1 ----
// PROVISIONAL (Wren, pending Jaden)
export type Turn1View = {
  hookShown: boolean
  speakerId: string | null
  lines: string[]
  choices: typeof HOOK_CHOICES
  locationId: string
  startKind: StartKind
}

export function beginTurn1(
  memory: unknown,
  start: { locationId: string; tile?: { regionId: string; tileX: number; tileY: number } | null },
): { memory: Mem; view: Turn1View } {
  const existing = readHookState(memory)
  if (existing) return { memory: asMem(memory), view: viewFor(memory, existing) }
  const startLocationId = canonLoc(start.locationId)
  const startKind = classifyStart(startLocationId)
  const hookShown = startKind === "harbor-non-docks" || startKind === "rivervale"
  let mem = asMem(memory)
  let state: HookState = {
    v: 1,
    startLocationId,
    startRegion: regionForLocation(startLocationId),
    startKind,
    tile: start.tile ?? null,
    shown: hookShown,
    answered: null,
    questOffered: hookShown,
    ferryUsed: false,
    currentLocationId: startLocationId,
    log: [],
  }
  if (hookShown) {
    mem = markOffered(mem, 1)
    state = { ...state, log: hookLines(state) }
  } else if (startKind === "docks") {
    // Docks start: authored sign-list opening, unchanged, no hook.
    mem = runQuestTurn(mem, DOCKS, 1)
    state = { ...state, log: [AUTHORED_SIGN_LIST_OPENING] }
  }
  mem = writeHookState(mem, state)
  return { memory: mem, view: viewFor(mem, state) }
}

function hookLines(state: HookState): string[] {
  const opener = REGION_OPENERS[state.startRegion === "rivervale" ? "rivervale" : "harbor-estuary"]
  return [opener, ...FRAMING_LINES]
}

function viewFor(memory: unknown, state: HookState): Turn1View {
  const pending = state.shown && state.answered === null && !questActiveOrDone(memory)
  return {
    hookShown: pending,
    speakerId: pending ? HOOK_SPEAKER_ID : null,
    lines: state.log,
    choices: pending ? HOOK_CHOICES : [],
    locationId: state.currentLocationId,
    startKind: state.startKind,
  }
}

function questActiveOrDone(memory: unknown) {
  const row = questRow(memory)
  return !!row && row.status !== "available"
}

export function currentView(memory: unknown): Turn1View | null {
  const state = readHookState(memory)
  return state ? viewFor(memory, state) : null
}

// ---- choices ----
// PROVISIONAL (Wren, pending Jaden)
export type ChoiceResult = { memory: Mem; ok: boolean; lines: string[]; reason?: string }

export function answerHook(memory: unknown, choice: HookChoiceId, turn = 1): ChoiceResult {
  const state = readHookState(memory)
  if (!state || !state.shown) return { memory: asMem(memory), ok: false, lines: [], reason: "no hook" }
  if (state.answered !== null || questActiveOrDone(memory))
    return { memory: asMem(memory), ok: false, lines: [], reason: "hook already answered" }
  let mem = asMem(memory)
  let lines: string[] = []
  let next: HookState = { ...state, answered: choice }

  if (choice === "wit" || choice === "risk") {
    // Costs nothing: quest stays offered, no flag, no bond change, no move.
    lines = [...(choice === "wit" ? WIT_LINES : RISK_LINES)]
  } else if (choice === "heart") {
    if (state.startKind === "rivervale") {
      const ferry = rideHookFerry(mem, next)
      if (!ferry.ok) return { memory: asMem(memory), ok: false, lines: [], reason: ferry.reason }
      next = ferry.state
      lines = [FERRY_LINE]
    } else {
      // Harbor non-Docks start (test coverage only; no live start reaches it today):
      // walk to the Docks inside Harbor, no ferry.
      next = { ...next, currentLocationId: DOCKS }
    }
    mem = runQuestTurn(mem, DOCKS, turn)
    next = { ...next, questOffered: false }
    lines = [...lines, AUTHORED_SIGN_LIST_OPENING]
  }
  next = { ...next, log: [...state.log, ...lines] }
  mem = writeHookState(syncWorldLocation(mem, next.currentLocationId), next)
  return { memory: mem, ok: true, lines }
}

function syncWorldLocation(memory: Mem, locationId: string): Mem {
  const world = memory.world
  if (world && typeof world === "object" && !Array.isArray(world)) {
    return { ...memory, world: { ...(world as Mem), currentLocationId: locationId } }
  }
  return memory
}

// ---- hook ferry ----
// PROVISIONAL (Leo/Wren, pending Jaden): call 2. After wit or risk on a Rivervale start,
// the Rivervale ferryman keeps offering the hook ferry until the main quest is accepted,
// so it is not single-use before acceptance. It is spent once the quest is accepted or
// once it has carried the player to the Docks. No Chapter 2 deferral: G1 stays locked
// both ways for normal travel (see tryTravel). The ferry is the only G1 bypass.
export type FerryOffer = { offered: boolean; reason?: string }

export function hookFerryOffer(memory: unknown): FerryOffer {
  const state = readHookState(memory)
  if (!state) return { offered: false, reason: "no hook state" }
  if (state.startKind !== "rivervale") return { offered: false, reason: "ferry is for Rivervale starts" }
  if (state.ferryUsed && questActiveOrDone(memory)) return { offered: false, reason: "ferry spent: already carried you to the Docks" }
  if (questActiveOrDone(memory)) return { offered: false, reason: "ferry spent: main quest already accepted" }
  if (state.answered === null) return { offered: false, reason: "answer the turn-1 hook first" }
  if (state.answered === "heart") return { offered: false, reason: "ferry spent: already carried you to the Docks" }
  if (canonLoc(state.currentLocationId) === DOCKS) return { offered: false, reason: "already at the Docks" }
  return { offered: true }
}

function rideHookFerry(
  memory: unknown,
  state: HookState,
): { ok: boolean; state: HookState; reason?: string } {
  if (state.startKind !== "rivervale") return { ok: false, state, reason: "ferry is for Rivervale starts" }
  if (state.ferryUsed && questActiveOrDone(memory)) return { ok: false, state, reason: "ferry spent: already carried you to the Docks" }
  if (questActiveOrDone(memory)) return { ok: false, state, reason: "ferry spent: main quest already accepted" }
  return { ok: true, state: { ...state, ferryUsed: true, currentLocationId: DOCKS } }
}

/**
 * Later ferry request (after wit or risk). Rides while offered: lands at the Docks and
 * starts the authored sign-list opening, quest active at sign_list. Refused once spent.
 */
export function requestHookFerryAgain(memory: unknown, turn = 2): ChoiceResult {
  const state = readHookState(memory)
  const offer = hookFerryOffer(memory)
  if (!state || !offer.offered) return { memory: asMem(memory), ok: false, lines: [], reason: offer.reason }
  const ferry = rideHookFerry(memory, state)
  if (!ferry.ok) return { memory: asMem(memory), ok: false, lines: [], reason: ferry.reason }
  let mem = runQuestTurn(asMem(memory), DOCKS, turn)
  const lines = [FERRY_LINE, AUTHORED_SIGN_LIST_OPENING]
  const next: HookState = { ...ferry.state, questOffered: false, log: [...state.log, ...lines] }
  mem = writeHookState(syncWorldLocation(mem, DOCKS), next)
  return { memory: mem, ok: true, lines }
}

/**
 * Deferred hook: after wit/risk the quest stays offered; going to the Docks later
 * starts sign-list as authored.
 */
export function arriveAtDocks(memory: unknown, turn = 2): ChoiceResult {
  const state = readHookState(memory)
  if (!state) return { memory: asMem(memory), ok: false, lines: [], reason: "no hook state" }
  let mem = asMem(memory)
  // Walking there is normal travel, so G1 applies; a Rivervale player uses the hook ferry.
  const travel = tryTravel(mem, state.currentLocationId, DOCKS)
  if (!travel.ok) return { memory: mem, ok: false, lines: [], reason: travel.reason }
  mem = runQuestTurn(mem, DOCKS, turn)
  const next: HookState = {
    ...state,
    currentLocationId: DOCKS,
    questOffered: false,
    log: [...state.log, AUTHORED_SIGN_LIST_OPENING],
  }
  mem = writeHookState(syncWorldLocation(mem, DOCKS), next)
  return { memory: mem, ok: true, lines: [AUTHORED_SIGN_LIST_OPENING] }
}

// ---- G1 travel lock ----
// PROVISIONAL (Leo/Wren, pending Jaden): call 3. The G1 lock is now authored in content:
// the loc-lantern-bridge -> loc-harbor-docks exit in batch-02-rivervale.json carries
// "lockedUntil": "chapter_2_complete" (same field and flag naming as other packs).
// loc-harbor-docks has no Rivervale exit (known one-way edge), so the reverse direction
// has no authored exit; it is refused here because no exit exists and G1 is locked.
// This check reads the content lock instead of hardcoding it, so content is the single
// source of truth for Rivervale -> Docks. The hook ferry bypasses tryTravel entirely.
type ContentExit = { to?: string; lockedUntil?: string }
type ContentLocation = { id?: string; explore?: { exits?: ContentExit[] } }

function contentExit(from: string, to: string): ContentExit | null {
  for (const loc of rivervaleLocations as ContentLocation[]) {
    if (canonLoc(loc.id) !== from) continue
    for (const exit of loc.explore?.exits ?? []) if (canonLoc(exit.to) === to) return exit
  }
  return null
}

/** The authored lockedUntil flag on an exit, or null when the exit is unlocked or absent. */
export function authoredLock(from: string, to: string): string | null {
  return contentExit(canonLoc(from), canonLoc(to))?.lockedUntil ?? null
}

export function g1Locked(memory: unknown): boolean {
  return !readQuestFlags(memory).includes(G1_FLAG)
}

export function tryTravel(memory: unknown, from: string, to: string): { ok: boolean; reason?: string } {
  const a = canonLoc(from)
  const b = canonLoc(to)
  const bRiv = regionForLocation(b) === "rivervale"
  const flags = readQuestFlags(memory)
  const exit = contentExit(a, b)
  if (exit?.lockedUntil && !flags.includes(exit.lockedUntil))
    return { ok: false, reason: "G1 locked until " + exit.lockedUntil }
  if (a === DOCKS && bRiv) {
    // No authored reverse exit; G1 stays locked Docks -> Rivervale until chapter_2_complete.
    if (!flags.includes(G1_FLAG)) return { ok: false, reason: "G1 locked until chapter_2_complete" }
  }
  return { ok: true }
}

// ---- persistence ----
// PROVISIONAL (Wren, pending Jaden)
export function serializeMemory(memory: unknown): string {
  return JSON.stringify(memory)
}

export function reloadMemory(saved: string): Mem {
  return JSON.parse(saved) as Mem
}
