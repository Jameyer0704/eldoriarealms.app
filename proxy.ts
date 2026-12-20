import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { guestPlayExchangeRedirect } from "@/lib/auth/guest-play-exchange"

export function proxy(request: NextRequest) {
  return guestPlayExchangeRedirect(request) ?? NextResponse.next()
}

export const config = {
  matcher: ["/game/:sessionId"],
}
