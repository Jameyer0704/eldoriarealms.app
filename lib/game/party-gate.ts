export const PARTY_MUTE_MARK = "__party_muted"

export const JOIN_AGE_GATE_MESSAGE =
  "This adventure is for players who are 18 or older. Sign in and confirm your date of birth on Account, then open the invite again."

export const JOIN_KICKED_MESSAGE = "The host removed you from this adventure."

export const PARTY_MUTED_MESSAGE = "The host has muted you. You can still read the story."

export const PARTY_HOST_OUT_OF_TURNS =
  "The host is out of party turns for now."

export type JoinBlock = "open" | "age" | "kicked"

export function joinBlock(input: {
  contentMode: string | null | undefined
  adult: boolean
  kicked: boolean
}): JoinBlock {
  if (input.kicked) return "kicked"
  if (input.contentMode === "mature" && !input.adult) return "age"
  return "open"
}

export function canEnableMature(input: { hostAdult: boolean; everySeatAdult: boolean }): boolean {
  return input.hostAdult && input.everySeatAdult
}

export function tableNarrationMode(input: {
  contentMode: string | null | undefined
  everySeatAdult: boolean
  actorAdult: boolean
}): "mature" | "standard" {
  if (input.contentMode !== "mature") return "standard"
  if (!input.everySeatAdult || !input.actorAdult) return "standard"
  return "mature"
}

export function isPlayerMuted(conditions: string[] | null | undefined): boolean {
  return (conditions ?? []).includes(PARTY_MUTE_MARK)
}

export function withPlayerMuted(conditions: string[] | null | undefined, muted: boolean): string[] {
  const rest = (conditions ?? []).filter((entry) => entry !== PARTY_MUTE_MARK)
  return muted ? [...rest, PARTY_MUTE_MARK] : rest
}

export interface PartyGateState {
  kickedUserIds: string[]
}

export function parsePartyGate(raw: unknown): PartyGateState {
  if (!raw || typeof raw !== "object") return { kickedUserIds: [] }
  const ids = (raw as { kickedUserIds?: unknown }).kickedUserIds
  if (!Array.isArray(ids)) return { kickedUserIds: [] }
  const kickedUserIds = ids
    .filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 80)
    .slice(0, 50)
  return { kickedUserIds }
}

export function rememberKick(gate: PartyGateState, userId: string): PartyGateState {
  if (!userId || gate.kickedUserIds.includes(userId)) return gate
  return { kickedUserIds: [...gate.kickedUserIds, userId].slice(-50) }
}

export function isKicked(gate: PartyGateState, userId: string): boolean {
  return gate.kickedUserIds.includes(userId)
}

export function isPlayerFacingCondition(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length > 0 && trimmed.length <= 40 && !trimmed.startsWith("__")
}

export const REPORT_REASONS = ["harassment", "spam", "unsafe", "other"] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

export interface ModerationReport {
  v: 1
  target: "player" | "room"
  targetPlayerId: string | null
  reason: ReportReason
  note: string
}

function cleanNote(note: string): string {
  return note.replace(/[\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 280)
}

export function serializeModerationReport(report: ModerationReport): string {
  const note = cleanNote(report.note)
  return JSON.stringify({
    v: 1,
    target: report.target,
    targetPlayerId: report.target === "player" ? report.targetPlayerId : null,
    reason: report.reason,
    note,
  })
}

export function parseModerationReport(message: string): ModerationReport | null {
  try {
    const raw = JSON.parse(message) as Partial<ModerationReport>
    if (raw.v !== 1) return null
    if (raw.target !== "player" && raw.target !== "room") return null
    if (!REPORT_REASONS.includes(raw.reason as ReportReason)) return null
    const targetPlayerId =
      raw.target === "player" && typeof raw.targetPlayerId === "string" ? raw.targetPlayerId : null
    if (raw.target === "player" && !targetPlayerId) return null
    return {
      v: 1,
      target: raw.target,
      targetPlayerId,
      reason: raw.reason as ReportReason,
      note: cleanNote(typeof raw.note === "string" ? raw.note : ""),
    }
  } catch {
    return null
  }
}

/** Whether joining is blocked for adult-content sessions (server-side gate input). */
export function sessionRequiresAdultForJoin(contentMode: string | null | undefined): boolean {
  return contentMode === "mature"
}