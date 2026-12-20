import { NextResponse } from "next/server"

import { exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { resolveExplorePlayerAction } from "@/lib/game/explore/action-resolve"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 })
  }

  const parsed = exploreActionRequestSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request", detail: parsed.error.flatten() }, { status: 400 })
  }

  const body = parsed.data
  const rawScene = getExploreSceneByLocationId(body.locationId)
  if (!rawScene) {
    return NextResponse.json({ error: "unknown_location" }, { status: 404 })
  }

  const scene = sceneForRenderer(rawScene)
  const result = resolveExplorePlayerAction(body, scene)
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  })
}