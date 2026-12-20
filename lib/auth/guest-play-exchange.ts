import { NextResponse, type NextRequest } from "next/server"
import {
  GUEST_PLAY_COOKIE,
  guestPlayCookieFromTicket,
} from "@/lib/auth/guest-play-cookie"

const GAME_SESSION_PATH = /^\/game\/([^/]+)$/

export function guestPlayExchangeRedirect(request: NextRequest): NextResponse | null {
  const ticket = request.nextUrl.searchParams.get("guest_play")
  if (!ticket) return null
  const match = request.nextUrl.pathname.match(GAME_SESSION_PATH)
  if (!match?.[1]) return null

  const sessionId = decodeURIComponent(match[1])
  const clean = request.nextUrl.clone()
  clean.searchParams.delete("guest_play")
  const response = NextResponse.redirect(clean)

  const secret = process.env.BETTER_AUTH_SECRET?.trim() ?? ""
  const exchanged = secret
    ? guestPlayCookieFromTicket(ticket, sessionId, secret)
    : null
  if (exchanged) {
    response.cookies.set(GUEST_PLAY_COOKIE, exchanged.value, exchanged.options)
  }
  return response
}
