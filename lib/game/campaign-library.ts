import { readCourtRecord } from "./court-record"
import { savedPostscript } from "./court-postscript"
import { voyageGoal, voyageJournal } from "@/lib/game/voyage-journal"
import { readTide, tideView } from "@/lib/game/tideglass"
import { stops } from "@/lib/game/world-view"
import { arrivalAt } from "./arrival"
import { sanitizeField } from "@/lib/ai/sanitize"

function firstVoyageLead(scene: string): string {
  const trimmed = scene.trim()
  const match = trimmed.match(/^[^.!?]+[.!?]/)
  return match ? match[0].trim() : trimmed.slice(0, 140).trim()
}

export interface CampaignLibraryCard {
  sessionId: string
  name: string
  status: "waiting" | "playing" | "paused" | "finished"
  archivedAt: string | null
  isOwner: boolean
  characterName: string | null
  portraitUrl: string | null
  portraitAssetKey: string | null
  traveler?: { look: string; ancestry?: string }
  location: string
  scenarioLabel: string | null
  scenarioId?: string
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
  traveler?: CampaignLibraryCard["traveler"]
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
  const memory = input.memory as {
    tideglass?: unknown
    courtRecord?: unknown
    starterScenarioId?: unknown
    lastTurn?: unknown
    rewindSpent?: unknown
  } | null
  const history = readTide(memory?.tideglass)
  const tide = history && tideView(history)
  const turns = Number.isFinite(input.turnCount) ? Math.max(0, Math.floor(input.turnCount)) : 0
  const lastPlayed = typeof input.lastPlayedAt === "string" ? new Date(input.lastPlayedAt) : input.lastPlayedAt
  const lastIso = lastPlayed && !Number.isNaN(lastPlayed.getTime()) ? lastPlayed.toISOString() : null
  const portraitUrl = input.portraitUrl?.trim() ? input.portraitUrl.trim() : null
  const maxPlayers = input.maxPlayers ?? 1
  const party: CampaignLibraryCard["party"] = maxPlayers <= 1 ? "solo" : "coop"
  const soloOwner = party === "solo" && input.viewerUserId === input.ownerUserId
  const activeTide = soloOwner && memory?.starterScenarioId === "sunken-court" && tide && !tide.complete
  const outing = activeTide && history?.outing && history.outing.at !== "story"
    ? stops[history.outing.at] : undefined
  // A narrator turn may survive chat expiry. Conversely, taking a quest
  // action retires its snapshot even while the earlier chat is still visible.
  const freeplay = activeTide && (!!memory.lastTurn ||
    (turns > 0 && (memory.rewindSpent !== true || (!tide.step && !history?.outing))))
  const seat = input.location?.trim()
  const arrival = activeTide && !tide.step && !outing && !freeplay ? arrivalAt(seat) : undefined
  const location = activeTide
    ? arrival?.location || ((freeplay || outing) && seat) || outing || tide.place
    : seat || "Rivervale"
  // A retained chat count of zero is compatible with a finished crossing.
  // Only the solo owner gets a lead. Never forward the letter or chat text.
  const showLead = soloOwner && !archivedAt && input.status !== "finished"
  const progress = showLead && memory?.starterScenarioId === "sunken-court"
    ? readCourtRecord(memory.courtRecord, history) : undefined
  const note = history && progress && savedPostscript(history, progress)
  const lead = !showLead || freeplay || outing ? undefined
    : arrival ? firstVoyageLead(arrival.scene)
    : history && note ? voyageJournal(history, note).goal
    : history && tide && (!tide.complete || !turns) ? voyageGoal(history) : undefined
  let prologueLabel: string | undefined
  if (soloOwner && tide) {
    if (freeplay) {
      // With a retained turn count the shelf already shows turns and recency.
      if (!turns) prologueLabel = "Free play · Saved"
    } else if (arrival) {
      prologueLabel = "First evening in Eldoria"
    } else if (outing) {
      prologueLabel = "Exploring Tideglass Harbor"
    } else if (!tide.complete) {
      const progressLabel = tide.second ? tide.progress : `${tide.step} of 4 decisions`
      prologueLabel = `${tide.chapter} · ${tide.watch} · ${progressLabel}`
    } else if (!turns) {
      prologueLabel = !note ? `${tide.chapter} complete · First turn at court`
        : note.finch?.homecoming ? "Harbor signal · Answered"
        : note.finch?.chosen
          ? note.finch.delivered ? "The Glass Finch · Complete" : "The Glass Finch · In progress"
          : note.crossing?.spent ? "The borrowed hour · Complete" : "Court letters · In progress"
    }
  }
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
    ...(input.traveler && input.characterName?.trim() ? { traveler: input.traveler } : {}),
    location,
    scenarioLabel: input.scenarioLabel?.trim() ? input.scenarioLabel.trim() : null,
    ...(soloOwner && typeof memory?.starterScenarioId === "string" ? { scenarioId: memory.starterScenarioId } : {}),
    turnCount: turns,
    lastPlayedAt: turns > 0 ? lastIso : null,
    ...(lead ? { voyageLead: lead } : {}),
    ...(prologueLabel ? { prologueLabel } : {}),
    lastPlayedLabel: note && !turns ? "Saved at court"
      : !turns && (freeplay || outing) ? "Saved in Tideglass"
      : formatLastPlayed(turns > 0 ? lastIso : null, input.nowMs),
    party,
    createdAt,
  }
}
