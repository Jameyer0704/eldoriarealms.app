import type { ActionResult, ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { PlayerAction } from "@/lib/game/explore/schema"

export async function submitExplorePlayerAction(
  payload: ExploreActionRequest,
): Promise<ActionResult> {
  const res = await fetch("/api/explore/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `explore_action_http_${res.status}`)
  }
  return (await res.json()) as ActionResult
}

export function makeHotspotPlayerAction(args: {
  sessionId: string
  source: PlayerAction["source"]
  verb: PlayerAction["verb"] & string
  hotspotId: string
  kind: NonNullable<PlayerAction["target"]>["kind"]
  clientTurn: number
  actionId?: string
}): PlayerAction {
  return {
    id: args.actionId ?? crypto.randomUUID(),
    sessionId: args.sessionId,
    source: args.source,
    verb: args.verb,
    target: { kind: args.kind, id: args.hotspotId },
    clientTurn: args.clientTurn,
  }
}