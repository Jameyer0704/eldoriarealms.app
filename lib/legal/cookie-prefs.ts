export const COOKIE_PREFS_NAME = "eldoria_cookie_prefs"

export interface CookiePrefs {
  v: 1
  analytics: boolean
}

export function parseCookiePrefs(raw: string | null): CookiePrefs | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as unknown
    if (
      parsed &&
      typeof parsed === "object" &&
      (parsed as CookiePrefs).v === 1 &&
      typeof (parsed as CookiePrefs).analytics === "boolean"
    ) {
      return parsed as CookiePrefs
    }
  } catch {
    /* invalid */
  }
  return null
}

export function serializeCookiePrefs(prefs: CookiePrefs): string {
  return JSON.stringify(prefs)
}

export function analyticsAllowed(prefs: CookiePrefs | null, globalPrivacyControl: boolean): boolean {
  if (globalPrivacyControl) return false
  return prefs?.analytics === true
}

export function writeStoredCookiePrefs(prefs: CookiePrefs): void {
  if (typeof document === "undefined") return
  const serialized = serializeCookiePrefs(prefs)
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${COOKIE_PREFS_NAME}=${encodeURIComponent(serialized)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
  try {
    localStorage.setItem(COOKIE_PREFS_NAME, serialized)
  } catch {
    /* quota or privacy mode */
  }
  window.dispatchEvent(new CustomEvent("eldoria-cookie-prefs"))
}

export function readCookiePrefsFromDocument(): CookiePrefs | null {
  if (typeof document === "undefined") return null
  const match = document.cookie
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${COOKIE_PREFS_NAME}=`))
  const raw = match ? match.slice(COOKIE_PREFS_NAME.length + 1) : null
  if (raw) {
    const fromCookie = parseCookiePrefs(decodeURIComponent(raw))
    if (fromCookie) return fromCookie
  }
  try {
    return parseCookiePrefs(localStorage.getItem(COOKIE_PREFS_NAME))
  } catch {
    return null
  }
}