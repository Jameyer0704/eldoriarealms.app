import type { CanonFields, HeroineCanon, StoryMemoryWithCanon, WorldCanon } from "@/lib/game/canon/types"
import { aliasLocationId } from "@/lib/game/location-id"
import { resolveLocationId } from "@/lib/game/locations"
import { defaultWorldClock, mapSceneTimeOfDay, readWorldClock } from "@/lib/game/world-clock"
import type { StoryMemory } from "@/lib/game/story-memory"
import type { TimeOfDay } from "@/lib/game/world-clock"

const MAX_FACTS = 60

function clampRep(n: number): number {
  return Math.min(5, Math.max(-5, Math.floor(n)))
}

function readHeroine(raw: unknown, defaults: HeroineCanon): HeroineCanon {
  if (!raw || typeof raw !== "object") return defaults
  const h = raw as HeroineCanon
  return {
    name: typeof h.name === "string" ? h.name.slice(0, 80) : defaults.name,
    pronouns: typeof h.pronouns === "string" ? h.pronouns.slice(0, 40) : defaults.pronouns,
    archetype: typeof h.archetype === "string" ? h.archetype.slice(0, 80) : defaults.archetype,
    origin: typeof h.origin === "string" ? h.origin.slice(0, 120) : defaults.origin,
    appearanceSummary:
      typeof h.appearanceSummary === "string"
        ? h.appearanceSummary.slice(0, 140)
        : defaults.appearanceSummary,
    reputation:
      h.reputation && typeof h.reputation === "object"
        ? Object.fromEntries(
            Object.entries(h.reputation).map(([k, v]) => [k, clampRep(Number(v) || 0)]),
          )
        : defaults.reputation,
    titles: Array.isArray(h.titles)
      ? h.titles.filter((t) => typeof t === "string").slice(0, 12)
      : defaults.titles,
    wounds: Array.isArray(h.wounds)
      ? h.wounds
          .filter((w) => w && typeof w === "object")
          .map((w) => {
            const sevRaw = String((w as { severity?: string }).severity ?? "").toLowerCase()
            return {
            id: String((w as { id?: string }).id ?? "wound").slice(0, 40),
            label: String((w as { label?: string }).label ?? "").slice(0, 120),
            severity: (["scratch", "bleeding", "scarred", "cursed"] as const).includes(
              sevRaw as "scratch",
            )
              ? (sevRaw as HeroineCanon["wounds"][0]["severity"])
              : "scratch",
            source: String((w as { source?: string }).source ?? "scene").slice(0, 80),
            turnInflicted: Number((w as { turnInflicted?: number }).turnInflicted) || 0,
            healed: Boolean((w as { healed?: boolean }).healed),
          }})
          .slice(0, 16)
      : defaults.wounds,
    secretsKnown: Array.isArray(h.secretsKnown)
      ? h.secretsKnown.filter((s) => typeof s === "string").slice(0, 24)
      : defaults.secretsKnown,
    vows: Array.isArray(h.vows)
      ? h.vows
          .filter((v) => v && typeof v === "object")
          .map((v) => ({
            id: String((v as { id?: string }).id ?? "vow").slice(0, 40),
            withNpcId: String((v as { withNpcId?: string }).withNpcId ?? "").slice(0, 40),
            text: String((v as { text?: string }).text ?? "").slice(0, 100),
            status: ((): "open" | "kept" | "broken" => {
              const st = (v as { status?: string }).status
              if (st === "kept" || st === "broken") return st
              return "open"
            })(),
            turn: Number((v as { turn?: number }).turn) || 0,
          }))
          .slice(0, 12)
      : defaults.vows,
    magicAffinity:
      h.magicAffinity && typeof h.magicAffinity === "object"
        ? {
            school: String((h.magicAffinity as { school?: string }).school ?? "").slice(0, 40),
            corruption: Math.min(
              10,
              Math.max(0, Number((h.magicAffinity as { corruption?: number }).corruption) || 0),
            ),
            ...((h.magicAffinity as { resonanceNpcId?: string }).resonanceNpcId
              ? {
                  resonanceNpcId: String(
                    (h.magicAffinity as { resonanceNpcId: string }).resonanceNpcId,
                  ).slice(0, 40),
                }
              : {}),
          }
        : defaults.magicAffinity,
  }
}

function readWorld(
  raw: unknown,
  memory: StoryMemory,
  defaults: WorldCanon,
): WorldCanon {
  if (!raw || typeof raw !== "object") return defaults
  const w = raw as WorldCanon
  const clockRead = readWorldClock(memory as unknown as Record<string, unknown>)
  const turnCount =
    typeof w.clock?.turnCount === "number"
      ? Math.max(0, Math.floor(w.clock.turnCount))
      : defaults.clock.turnCount
  return {
    clock: {
      day: w.clock?.day ?? clockRead.day,
      time: (w.clock?.time as TimeOfDay) ?? clockRead.time,
      turnCount,
    },
    currentLocationId:
      typeof w.currentLocationId === "string" && w.currentLocationId.length > 0
        ? (resolveLocationId(aliasLocationId(w.currentLocationId) ?? w.currentLocationId) ??
          w.currentLocationId)
        : resolveLocationId(memory.scene.where) ?? defaults.currentLocationId,
    currentRoomId: typeof w.currentRoomId === "string" ? w.currentRoomId : defaults.currentRoomId,
    discoveredLocationIds: Array.isArray(w.discoveredLocationIds)
      ? w.discoveredLocationIds.filter((id) => typeof id === "string").slice(0, 32)
      : defaults.discoveredLocationIds,
    revealedExitKeys: Array.isArray(w.revealedExitKeys)
      ? w.revealedExitKeys.filter((k) => typeof k === "string").slice(0, 48)
      : defaults.revealedExitKeys,
    worldFlags:
      w.worldFlags && typeof w.worldFlags === "object"
        ? (w.worldFlags as Record<string, boolean | string | number>)
        : defaults.worldFlags,
    factionTensions:
      w.factionTensions && typeof w.factionTensions === "object"
        ? Object.fromEntries(
            Object.entries(w.factionTensions).map(([k, v]) => [
              k,
              Math.min(5, Math.max(0, Number(v) || 0)),
            ]),
          )
        : defaults.factionTensions,
    deadNpcIds: Array.isArray(w.deadNpcIds)
      ? [...new Set(w.deadNpcIds.filter((id) => typeof id === "string"))]
      : defaults.deadNpcIds,
    bosses:
      w.bosses && typeof w.bosses === "object"
        ? (w.bosses as WorldCanon["bosses"])
        : defaults.bosses,
  }
}

export function canonHydrateHeroFields(input: {
  name: string
  pronouns?: string
  lookVibe?: string
}): Parameters<typeof defaultCanonFields>[1] {
  const look = input.lookVibe?.trim()
  return {
    name: input.name,
    pronouns: input.pronouns,
    ...(look ? { appearanceSummary: look } : {}),
  }
}

export function defaultCanonFields(memory: StoryMemory, hero?: {
  name?: string
  pronouns?: string
  archetype?: string
  appearanceSummary?: string
}): CanonFields {
  const clock = defaultWorldClock(memory.scene.timeOfDay)
  const loc = resolveLocationId(memory.scene.where) ?? "loc_harbor_docks"
  return {
    canonVersion: 2,
    heroine: {
      name: hero?.name ?? "Hero",
      pronouns: hero?.pronouns ?? memory.player.pronouns ?? "she/her",
      archetype: hero?.archetype ?? "Adventurer",
      origin: memory.starterScenarioId ?? "Harbor Estuary",
      appearanceSummary: (hero?.appearanceSummary ?? memory.lookVibe ?? "").slice(0, 140),
      reputation: {},
      titles: [],
      wounds: [],
      secretsKnown: [],
      vows: [],
    },
    world: {
      clock: { ...clock, turnCount: 0 },
      currentLocationId: loc,
      currentRoomId: "default",
      discoveredLocationIds: [loc],
      revealedExitKeys: [],
      worldFlags: {},
      factionTensions: {},
      deadNpcIds: [],
      bosses: {},
    },
    canonFacts: [],
    rollingSummary: { text: "", throughTurn: 0, chapterIndex: 0 },
  }
}

export function hydrateCanonFields(
  memory: StoryMemory,
  hero?: Parameters<typeof defaultCanonFields>[1],
): StoryMemoryWithCanon & CanonFields {
  const defaults = defaultCanonFields(memory, hero)
  const raw = memory as StoryMemoryWithCanon
  if (raw.canonVersion !== 2) {
    return {
      ...memory,
      ...defaults,
    }
  }
  return {
    ...memory,
    canonVersion: 2,
    heroine: readHeroine(raw.heroine, defaults.heroine),
    world: readWorld(raw.world, memory, defaults.world),
    canonFacts: Array.isArray(raw.canonFacts)
      ? raw.canonFacts.slice(0, MAX_FACTS)
      : defaults.canonFacts,
    rollingSummary: raw.rollingSummary?.text
      ? {
          text: raw.rollingSummary.text.slice(0, 900),
          throughTurn: raw.rollingSummary.throughTurn ?? 0,
          chapterIndex: raw.rollingSummary.chapterIndex ?? 0,
          openCliffhanger: raw.rollingSummary.openCliffhanger?.slice(0, 160),
        }
      : defaults.rollingSummary,
  }
}

export function bumpCanonTurnCount(memory: StoryMemoryWithCanon): StoryMemoryWithCanon & CanonFields {
  const hydrated = hydrateCanonFields(memory)
  return {
    ...hydrated,
    world: {
      ...hydrated.world,
      clock: {
        ...hydrated.world.clock,
        turnCount: hydrated.world.clock.turnCount + 1,
      },
    },
  }
}