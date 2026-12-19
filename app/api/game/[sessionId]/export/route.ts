import { NextRequest, NextResponse } from "next/server"
import { and, asc, eq } from "drizzle-orm"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { checkRateLimit } from "@/lib/security/rate-limit"
import {
  buildStoryBook,
  formatStoryBookHtml,
  storyBookFilename,
  storyBookHtmlFilename,
} from "@/lib/game/story-export"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 })
  }
  let userId: string
  try {
    userId = (await requirePlayUser()).id
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
    }
    throw err
  }
  const rate = await checkRateLimit(`story-export:${userId}`, { limit: 10, windowSeconds: 3600 })
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many exports. Try again later." }, { status: 429 })
  }

  const [game] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!game) return NextResponse.json({ error: "Not found." }, { status: 404 })

  const [seat] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .limit(1)
  if (game.owner_user_id !== userId && !seat) {
    return NextResponse.json({ error: "You don't have access to this story." }, { status: 403 })
  }

  const events = await db
    .select({
      event_type: gameEvents.event_type,
      message: gameEvents.message,
      created_at: gameEvents.created_at,
    })
    .from(gameEvents)
    .where(eq(gameEvents.session_id, sessionId))
    .orderBy(asc(gameEvents.created_at))
    .limit(800)

  const input = {
    title: game.name,
    memory: game.story_memory,
    events: events.map((e) => ({
      event_type: e.event_type,
      message: e.message,
      created_at: e.created_at.toISOString(),
    })),
  }

  const wantHtml = request.nextUrl.searchParams.get("format") === "html"
  const body = wantHtml ? formatStoryBookHtml(input) : buildStoryBook(input)
  const filename = wantHtml ? storyBookHtmlFilename(game.name) : storyBookFilename(game.name)
  const headers: Record<string, string> = {
    "Content-Type": wantHtml ? "text/html; charset=utf-8" : "text/markdown; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  }
  if (wantHtml) {
    headers["X-Content-Type-Options"] = "nosniff"
    headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'"
  }

  return new NextResponse(body, {
    status: 200,
    headers,
  })
}