export const DM_STREAM_MAX_BYTES = 12_000
export const BROADCAST_MAX_BYTES = 4_096
export const ACTION_MAX_CHARS = 2000
export const APPROACH_MAX_CHARS = 32
export const ACTION_ID_MAX_CHARS = 80
export const SESSION_ID_MAX_CHARS = 80
export const BROADCAST_DATA_MAX_CHARS = 2000

export type JsonBodyFailure = {
  ok: false
  status: 400 | 413
  error: "Invalid request" | "Payload too large"
}

export type JsonBodyResult = { ok: true; value: Record<string, unknown> } | JsonBodyFailure

function concatBytes(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

export async function readBoundedJson(req: Request, maxBytes: number): Promise<JsonBodyResult> {
  const declared = req.headers.get("content-length")
  if (declared !== null) {
    const size = Number(declared)
    if (!Number.isFinite(size) || size < 0) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    if (size > maxBytes) {
      return { ok: false, status: 413, error: "Payload too large" }
    }
  }

  if (!req.body) {
    return { ok: false, status: 400, error: "Invalid request" }
  }

  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        return { ok: false, status: 413, error: "Payload too large" }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false, status: 400, error: "Invalid request" }
  }

  const text = new TextDecoder().decode(concatBytes(chunks, total))
  if (!text.trim()) return { ok: false, status: 400, error: "Invalid request" }
  try {
    const value = JSON.parse(text) as unknown
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    return { ok: true, value: value as Record<string, unknown> }
  } catch {
    return { ok: false, status: 400, error: "Invalid request" }
  }
}

export interface DmStreamExploreAction {
  action: Record<string, unknown>
  locationId: string
  /** Authored dialogue id; resolved on the server. */
  authoredGreetingId?: string
  exploreState?: Record<string, unknown>
}

export interface DmStreamBody {
  sessionId: string
  action?: string
  roll?: boolean
  requestId?: string
  opening?: boolean
  approach?: string
  actionId?: string
  exploreAction?: DmStreamExploreAction
}

export function parseDmStreamFields(
  value: Record<string, unknown>,
): { ok: true; body: DmStreamBody } | { ok: false; status: 400; error: "Invalid request" | "Missing session" } {
  const sessionId = value.sessionId
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return { ok: false, status: 400, error: "Missing session" }
  }
  if (sessionId.length > SESSION_ID_MAX_CHARS) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  const body: DmStreamBody = { sessionId }
  if (value.action !== undefined) {
    if (typeof value.action !== "string" || value.action.length > ACTION_MAX_CHARS) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    body.action = value.action
  }
  if (value.approach !== undefined) {
    if (typeof value.approach !== "string" || value.approach.length > APPROACH_MAX_CHARS) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    body.approach = value.approach
  }
  if (value.actionId !== undefined) {
    if (
      typeof value.actionId !== "string" ||
      !value.actionId.trim() ||
      value.actionId.length > ACTION_ID_MAX_CHARS
    ) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    body.actionId = value.actionId.trim()
  }
  if (value.roll !== undefined) {
    if (typeof value.roll !== "boolean") return { ok: false, status: 400, error: "Invalid request" }
    body.roll = value.roll
  }
  if (value.requestId !== undefined) {
    if (typeof value.requestId !== "string" || !value.requestId || value.requestId.length > 128)
      return { ok: false, status: 400, error: "Invalid request" }
    body.requestId = value.requestId
  }
  if (value.opening !== undefined) {
    if (typeof value.opening !== "boolean") return { ok: false, status: 400, error: "Invalid request" }
    body.opening = value.opening
  }
  if (value.exploreAction !== undefined) {
    if (!value.exploreAction || typeof value.exploreAction !== "object" || Array.isArray(value.exploreAction)) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    const ea = value.exploreAction as Record<string, unknown>
    if (typeof ea.locationId !== "string" || !ea.locationId.trim() || ea.locationId.length > 128) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    if (!ea.action || typeof ea.action !== "object" || Array.isArray(ea.action)) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    const exploreAction: DmStreamExploreAction = {
      locationId: ea.locationId.trim(),
      ...(typeof ea.authoredGreetingId === "string" &&
      ea.authoredGreetingId.length > 0 &&
      ea.authoredGreetingId.length <= 200
        ? { authoredGreetingId: ea.authoredGreetingId }
        : {}),
      action: ea.action as Record<string, unknown>,
      ...(ea.exploreState && typeof ea.exploreState === "object" && !Array.isArray(ea.exploreState)
        ? { exploreState: ea.exploreState as Record<string, unknown> }
        : {}),
    }
    body.exploreAction = exploreAction
  }
  return { ok: true, body }
}

export function parseBroadcastFields(
  value: Record<string, unknown>,
):
  | { ok: true; eventType: "player_action"; eventData?: Record<string, unknown> }
  | { ok: false; status: 400; error: "Invalid request" } {
  if (value.eventType !== "player_action") {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  if (value.eventData === undefined) {
    return { ok: true, eventType: "player_action" }
  }
  if (!value.eventData || typeof value.eventData !== "object" || Array.isArray(value.eventData)) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  if (JSON.stringify(value.eventData).length > BROADCAST_DATA_MAX_CHARS) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  return { ok: true, eventType: "player_action", eventData: value.eventData as Record<string, unknown> }
}
