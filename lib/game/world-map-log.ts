import { locationNamesInText } from "@/lib/game/scene-location"
import { exactLocation } from "@/lib/game/locations"

export const DISCOVERED_LOCATION_CAP = 12

export interface DiscoveredLocation {
  name: string
  current: boolean
  visits: number
  mentions: number
  context: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function mapPlaceName(name: string): string {
  if (!/^loc[_-]/i.test(name)) return name
  return exactLocation(name)?.name ?? name
}

function qualifyPlaceName(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 80) return null
  return mapPlaceName(trimmed)
}

function collapseWS(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trim()}…`
}

function displayNameForKey(key: string, fallback: string): string {
  const needle = key.trim().toLowerCase()
  const official = locationNamesInText(key).find((name) => name.toLowerCase() === needle)
  return official ?? fallback
}

function parsePlaces(memory: Record<string, unknown> | null): string[] {
  if (!memory) return []
  const raw = memory.places
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const entry of raw) {
    const name = qualifyPlaceName(entry)
    if (name) out.push(name)
  }
  return out
}

type CurrentSource = "scene" | "places" | "player"

function resolveCurrent(
  memory: Record<string, unknown> | null,
  playerLocation?: string | null,
): { key: string; display: string; source: CurrentSource } | null {
  if (memory) {
    const scene = memory.scene
    if (isRecord(scene)) {
      const where = qualifyPlaceName(scene.where)
      if (where) {
        return { key: where.toLowerCase(), display: displayNameForKey(where, where), source: "scene" }
      }
    }
  }
  const places = parsePlaces(memory)
  if (places.length > 0) {
    const last = places[places.length - 1]!
    return { key: last.toLowerCase(), display: displayNameForKey(last, last), source: "places" }
  }
  const player = qualifyPlaceName(playerLocation ?? null)
  if (player) {
    return { key: player.toLowerCase(), display: displayNameForKey(player, player), source: "player" }
  }
  return null
}

interface RowAcc {
  display: string
  visits: number
  mentions: number
  context: string | null
  current: boolean
}

function mentionFromString(
  text: string,
  freeFormKeys: Set<string>,
  rows: Map<string, RowAcc>,
): void {
  const normalized = text.replace(/\s+/g, " ").trim()
  if (!normalized) return
  const catalog = locationNamesInText(normalized)
  const keys = new Set<string>()
  for (const name of catalog) keys.add(name.toLowerCase())
  for (const key of freeFormKeys) {
    if (normalized.toLowerCase().includes(key)) keys.add(key)
  }
  for (const key of keys) {
    const display = displayNameForKey(key, key)
    const existing = rows.get(key)
    if (!existing) {
      rows.set(key, {
        display,
        visits: 0,
        mentions: 1,
        context: null,
        current: false,
      })
    } else {
      existing.mentions += 1
    }
    const row = rows.get(key)!
    if (row.context === null) {
      const clipped = collapseWS(normalized, 80)
      row.context = clipped.toLowerCase() === row.display.toLowerCase() ? null : clipped
    }
  }
}

function collectScanStrings(memory: Record<string, unknown> | null): string[] {
  if (!memory) return []
  const out: string[] = []
  const facts = memory.facts
  if (Array.isArray(facts)) {
    for (const fact of facts) {
      if (typeof fact === "string") out.push(fact)
    }
  }
  const quests = memory.quests
  if (Array.isArray(quests)) {
    for (const quest of quests) {
      if (!isRecord(quest)) continue
      if (typeof quest.title === "string") out.push(quest.title)
      const objectives = quest.objectives
      if (Array.isArray(objectives)) {
        for (const objective of objectives) {
          if (!isRecord(objective)) continue
          if (typeof objective.text === "string") out.push(objective.text)
        }
      }
    }
  }
  const threads = memory.threads
  if (Array.isArray(threads)) {
    for (const thread of threads) {
      if (!isRecord(thread)) continue
      if (typeof thread.title === "string") out.push(thread.title)
      if (typeof thread.stakes === "string") out.push(thread.stakes)
    }
  }
  const npcs = memory.npcs
  if (Array.isArray(npcs)) {
    for (const npc of npcs) {
      if (!isRecord(npc)) continue
      if (typeof npc.lastSeen === "string") out.push(npc.lastSeen)
    }
  }
  return out
}

export function buildDiscoveredLocations(input: {
  memory: unknown
  playerLocation?: string | null
}): DiscoveredLocation[] {
  try {
    const memory = isRecord(input.memory) ? input.memory : null
    const places = parsePlaces(memory)
    const freeFormKeys = new Set<string>()
    for (const place of places) freeFormKeys.add(place.toLowerCase())
    if (memory && isRecord(memory.scene)) {
      const where = qualifyPlaceName(memory.scene.where)
      if (where) freeFormKeys.add(where.toLowerCase())
    }

    const visitCounts = new Map<string, number>()
    for (const place of places) {
      const key = place.toLowerCase()
      visitCounts.set(key, (visitCounts.get(key) ?? 0) + 1)
    }

    const current = resolveCurrent(memory, input.playerLocation)
    const rows = new Map<string, RowAcc>()

    const ensureRow = (key: string, display: string) => {
      if (!rows.has(key)) {
        rows.set(key, {
          display,
          visits: visitCounts.get(key) ?? 0,
          mentions: 0,
          context: null,
          current: false,
        })
      }
      return rows.get(key)!
    }

    for (const place of places) {
      const key = place.toLowerCase()
      ensureRow(key, displayNameForKey(place, place))
    }

    for (const [key, count] of visitCounts) {
      const row = ensureRow(key, displayNameForKey(key, key))
      row.visits = count
    }

    if (current) {
      const row = ensureRow(current.key, current.display)
      row.display = current.display
      row.current = true
      if ((row.visits ?? 0) === 0 && (current.source === "scene" || current.source === "player")) {
        row.visits = 1
      }
    }

    for (const text of collectScanStrings(memory)) {
      mentionFromString(text, freeFormKeys, rows)
    }

    const list = [...rows.values()].map((row) => ({
      name: row.display,
      current: row.current,
      visits: row.visits,
      mentions: row.mentions,
      context: row.context,
    }))

    list.sort((a, b) => {
      if (a.current !== b.current) return a.current ? -1 : 1
      const scoreA = a.visits + a.mentions
      const scoreB = b.visits + b.mentions
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.name.localeCompare(b.name)
    })

    return list.slice(0, DISCOVERED_LOCATION_CAP)
  } catch {
    return []
  }
}

export function travelPrefill(name: string): string {
  const clean = name
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    .slice(0, 80)
    .trim()
  if (!clean) return "I set out for the road ahead."
  return `I set out for ${mapPlaceName(clean)}.`
}
