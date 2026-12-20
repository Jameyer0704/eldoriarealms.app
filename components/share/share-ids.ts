/** Public share ids are unguessable and never reuse a session UUID. */
export const SHARE_ID_RE = /^sm_[a-f0-9]{32}$/

export const SESSION_UUID_RE = /^[0-9a-f-]{36}$/i

export function isShareId(value: string | null | undefined): value is string {
  return typeof value === "string" && SHARE_ID_RE.test(value)
}

export function isSessionUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && SESSION_UUID_RE.test(value)
}

export function sharePath(id: string): string {
  return `/s/${id}`
}
