export const LOBBY_VISITS_KEY = "eldoria_lobby_visits"
export const LOBBY_VISIT_MARKED_KEY = "eldoria_lobby_visit_marked"
export const IOS_INSTALL_DISMISSED_KEY = "eldoria_ios_install_dismissed"

export function isIosSafari(input: {
  userAgent: string
  maxTouchPoints: number
  standalone: boolean
}): boolean {
  if (input.standalone) return false
  const ua = input.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (input.maxTouchPoints > 1 && /Macintosh/.test(ua))
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return ios && safari
}

function readVisitCount(local: Pick<Storage, "getItem">): number {
  const raw = local.getItem(LOBBY_VISITS_KEY)
  if (raw == null) return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.floor(n)
}

export function noteLobbySession(
  local: Pick<Storage, "getItem" | "setItem">,
  session: Pick<Storage, "getItem" | "setItem">,
): number {
  if (session.getItem(LOBBY_VISIT_MARKED_KEY) === "1") {
    return readVisitCount(local)
  }
  session.setItem(LOBBY_VISIT_MARKED_KEY, "1")
  const next = readVisitCount(local) + 1
  local.setItem(LOBBY_VISITS_KEY, String(next))
  return next
}

export function iosInstallDismissed(local: Pick<Storage, "getItem">): boolean {
  return local.getItem(IOS_INSTALL_DISMISSED_KEY) === "1"
}

export function dismissIosInstall(local: Pick<Storage, "setItem">): void {
  local.setItem(IOS_INSTALL_DISMISSED_KEY, "1")
}

export function shouldShowIosInstallPrompt(input: {
  iosSafari: boolean
  visits: number
  dismissed: boolean
}): boolean {
  return input.iosSafari && input.visits >= 2 && !input.dismissed
}