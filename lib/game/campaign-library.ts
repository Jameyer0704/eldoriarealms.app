import { readCourtRecord } from "./court-record"
import { savedPostscript } from "./court-postscript"
import { voyageGoal, voyageJournal } from "@/lib/game/voyage-journal"
import { readTide, tideView } from "@/lib/game/tideglass"
import { sanitizeField } from "@/lib/ai/sanitize"

export interface CampaignLibraryCard {
  sessionId: string
  name: string
  status: "waiting" | "playing" | "paused" | "finished"
  archivedAt: string | null
  isOwner: boolean
  characterName: string | null
  portraitUrl: string | null
  portraitAssetKey: string | null
  location: string
  scenarioLabel: string | null
  turnCount: number
  lastPlayedAt: string | null
  lastPlayedLabel: string
  prologueLabel?: string
  voyageLead?: string
  party: "solo" | "coop"
  createdAt: string
}

export function sanitizeCampaignTitle(raw: unknown): string | null {
  if (typeof raw !== "string" && raw !== null && raw !== undefined) return null
  const cleaned = sanitizeField(typeof raw === "string" ? raw : "", 80)
  if (cleaned.length < 2) return null
  return cleaned
}

export function parseArchivedAt(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined
  const ms = Date.parse(raw)
  if (Number.isNaN(ms)) return undefined
  return new Date(ms).toISOString()
}

function copyMemoryObject(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  return { ...(raw as Record<string, unknown>) }
}

export function stampArchivedAt(raw: unknown, iso: string): Record<string, unknown> | null {
  const copy = copyMemoryObject(raw)
  if (!copy) return null
  return { ...copy, archivedAt: iso }
}

export function clearArchivedAt(raw: unknown): Record<string, unknown> | null {
  const copy = copyMemoryObject(raw)
  if (!copy) return null
  const { archivedAt: _drop, ...rest } = copy
  return rest
}

export function formatLastPlayed(iso: string | null, nowMs: number): string {
  if (!iso) return "Not started"
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return "Not started"
  const delta = nowMs - ms
  if (delta < 60_000) return "Just now"
  if (delta < 3_600_000) {
    const n = Math.max(1, Math.floor(delta / 60_000))
    return `${n} min ago`
  }
  if (delta < 86_400_000) {
    const n = Math.max(1, Math.floor(delta / 3_600_000))
    return `${n} hr ago`
  }
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
}

export function toCampaignCard(input: {
  sessionId: string
  name: string
  status: CampaignLibraryCard["status"]
  ownerUserId: string
  viewerUserId: string
  memory: unknown
  characterName: string | null
  location: string | null
  portraitUrl: string | null
  portraitAssetKey: string | null
  scenarioLabel: string | null
  turnCount: number
  lastPlayedAt: Date | string | null
  maxPlayers?: number
  createdAt?: Date | string | null
  nowMs: number
}): CampaignLibraryCard {
  const archivedAt = parseArchivedAt(
    input.memory && typeof input.memory === "object"
      ? (input.memory as { archivedAt?: unknown }).archivedAt
      : undefined,
  )
  const memory = input.memory as { tideglass?: unknown; courtRecord?: unknown; starterScenarioId?: unknown } | null
  const history = readTide(memory?.tideglass)
  const tide = history && tideView(history)
  const turns = Number.isFinite(input.turnCount) ? Math.max(0, Math.floor(input.turnCount)) : 0
  const lastPlayed = typeof input.lastPlayedAt === "string" ? new Date(input.lastPlayedAt) : input.lastPlayedAt
  const lastIso = lastPlayed && !Number.isNaN(lastPlayed.getTime()) ? lastPlayed.toISOString() : null
  const portraitUrl = input.portraitUrl?.trim() ? input.portraitUrl.trim() : null
  const maxPlayers = input.maxPlayers ?? 1
  const party: CampaignLibraryCard["party"] = maxPlayers <= 1 ? "solo" : "coop"
  // A retained chat count of zero is compatible with a finished crossing.
  // Only the solo owner gets a lead. Never forward the letter or chat text.
  const progress = party === "solo" && input.viewerUserId === input.ownerUserId &&
    memory?.starterScenarioId === "sunken-court" && !archivedAt && input.status !== "finished"
    ? readCourtRecord(memory.courtRecord, history) : undefined
  const note = history && progress && savedPostscript(history, progress)
  const lead = history && note ? voyageJournal(history, note).goal
    : history && tide && (!tide.complete || !turns) ? voyageGoal(history) : undefined
  let createdAt = ""
  if (input.createdAt instanceof Date && !Number.isNaN(input.createdAt.getTime())) {
    createdAt = input.createdAt.toISOString()
  } else if (typeof input.createdAt === "string") {
    const ms = Date.parse(input.createdAt)
    if (!Number.isNaN(ms)) createdAt = new Date(ms).toISOString()
  }
  return {
    sessionId: input.sessionId,
    name: input.name.trim() || "Adventure",
    status: input.status,
    archivedAt: archivedAt ?? null,
    isOwner: input.ownerUserId === input.viewerUserId,
    characterName: input.characterName?.trim() ? input.characterName.trim() : null,
    portraitUrl,
    portraitAssetKey: portraitUrl ? null : input.portraitAssetKey,
    location: tide && !tide.complete && party === "solo" && memory?.starterScenarioId === "sunken-court"
      ? tide.place : input.location?.trim() || "Rivervale",
    scenarioLabel: input.scenarioLabel?.trim() ? input.scenarioLabel.trim() : null,
    turnCount: turns,
    lastPlayedAt: turns > 0 ? lastIso : null,
    ...(lead ? { voyageLead: lead } : {}),
    ...(tide && !tide.complete
      ? { prologueLabel: `${tide.chapter} · ${tide.watch} · ${tide.second ? tide.progress : `${tide.step} of 4 decisions`}` }
      : tide && turns === 0
        ? { prologueLabel: note
            ? note.finch?.chosen
              ? note.finch.delivered ? "The Glass Finch · Complete" : "The Glass Finch · In progress"
              : note.crossing?.spent ? "The borrowed hour · Complete" : "Court letters · In progress"
            : `${tide.chapter} complete · First turn at court` }
        : {}),
    lastPlayedLabel: note && !turns ? "Saved at court" : formatLastPlayed(turns > 0 ? lastIso : null, input.nowMs),
    party,
    createdAt,
  }
}