import { NextRequest, NextResponse } from "next/server"
import { guestPlayExchangeRedirect } from "@/lib/auth/guest-play-exchange"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params
  const url = request.nextUrl.clone()
  url.pathname = `/game/${sessionId}`
  const rewritten = new NextRequest(url, request)
  return guestPlayExchangeRedirect(rewritten) ?? NextResponse.redirect(url)
}
