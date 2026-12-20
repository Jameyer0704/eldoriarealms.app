import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  buildWorld2dHotspotRequest,
  hintForHotspotAction,
  type World2dDmContext,
} from "@/lib/world2d/dm-handoff"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { buildNpcTalkContext, type NpcTalkContext } from "@/lib/world2d/npc/context"
import { normalizeNpcIdForSprite } from "@/lib/world2d/sprites-v1"

export type World2dDmSubmit = (payload: ExploreActionRequest, hint: string) => Promise<void>

export type DmHandoffTurn = {
  request: ExploreActionRequest
  hint: string
}

function sceneHotspots(scene: ExploreScene) {
  return scene.hotspots ?? []
}

export function hotspotIdForNpc(scene: ExploreScene, npcId: string, explicit?: string): string | null {
  if (explicit) {
    const canon = canonicalHotspotId(explicit)
    const hit = sceneHotspots(scene).find(
      (h) => canonicalHotspotId(h.id) === canon || h.refId === explicit || h.id === explicit,
    )
    if (hit) return hit.id
  }
  const want = normalizeNpcIdForSprite(npcId)
  const hit = sceneHotspots(scene).find((h) => {
    if (h.type !== "npc") return false
    const ref = normalizeNpcIdForSprite(h.refId ?? "")
    const id = normalizeNpcIdForSprite(h.id.replace(/^hs-npc-/, "").replace(/^hs-/, ""))
    return ref === want || id === want || canonicalHotspotId(h.id) === `hs-${want}`
  })
  return hit?.id ?? null
}

export function hotspotIdForLoot(scene: ExploreScene, lootId: string): string | null {
  const hit = sceneHotspots(scene).find((h) => {
    if (h.id === lootId || h.refId === lootId) return true
    return (h.loot ?? []).some((row) => row.itemId === lootId)
  })
  return hit?.id ?? sceneHotspots(scene).find((h) => h.type === "container" || h.type === "loot")?.id ?? null
}

export function hotspotIdForSign(scene: ExploreScene, text: string): string | null {
  const needle = text.trim().toLowerCase()
  const hit = sceneHotspots(scene).find((h) => {
    if (h.inspectText && needle && h.inspectText.toLowerCase().includes(needle.slice(0, 24))) return true
    if (h.label && needle && needle.includes(h.label.toLowerCase())) return true
    return false
  })
  return hit?.id ?? sceneHotspots(scene).find((h) => h.type === "object")?.id ?? null
}

export function hotspotIdForDoor(scene: ExploreScene, label: string, targetMap?: string): string | null {
  const hit = sceneHotspots(scene).find((h) => {
    if (h.type !== "door") return false
    if (targetMap && (h.refId?.includes(targetMap) || h.id.includes(targetMap.replace(/^loc-/, "")))) return true
    if (label && h.label.toLowerCase() === label.toLowerCase()) return true
    return false
  })
  return hit?.id ?? sceneHotspots(scene).find((h) => h.type === "door")?.id ?? null
}

function turnFor(
  ctx: World2dDmContext,
  verb: RadialActionVerb,
  hotspotId: string,
): DmHandoffTurn {
  const request = buildWorld2dHotspotRequest(ctx, verb, hotspotId)
  return {
    request,
    hint: hintForHotspotAction(ctx.scene, request, hotspotId),
  }
}

export function buildTalkHandoff(
  ctx: World2dDmContext,
  npcCtx: NpcTalkContext,
): DmHandoffTurn | null {
  const hotspotId = hotspotIdForNpc(ctx.scene, npcCtx.npc_id, npcCtx.hotspotId)
  if (!hotspotId) return null
  const turn = turnFor(ctx, "talk", hotspotId)
  const quest = npcCtx.activeQuest ? ` Quest: ${npcCtx.activeQuest.title}.` : ""
  turn.hint = `I talk to ${npcCtx.name} (${npcCtx.role}) at ${npcCtx.locationName} on ${npcCtx.mapId}.${quest}`
  return turn
}

export function buildHotspotHandoff(ctx: World2dDmContext, hotspotId: string): DmHandoffTurn {
  const hs = ctx.scene.hotspots.find(
    (h) => h.id === hotspotId || canonicalHotspotId(h.id) === canonicalHotspotId(hotspotId),
  )
  const verb = (hs?.defaultAction ?? "inspect") as RadialActionVerb
  const useVerb: RadialActionVerb =
    verb === "talk" || verb === "inspect" || verb === "open" || verb === "go_through" || verb === "pick_up"
      ? verb
      : "inspect"
  return turnFor(ctx, useVerb, hs?.id ?? hotspotId)
}

export function buildSignHandoff(ctx: World2dDmContext, text: string): DmHandoffTurn | null {
  const hotspotId = hotspotIdForSign(ctx.scene, text)
  if (!hotspotId) return null
  const turn = turnFor(ctx, "inspect", hotspotId)
  if (text.trim()) turn.hint = `I read the sign: ${text.trim()}`
  return turn
}

export function buildChestHandoff(
  ctx: World2dDmContext,
  loot: { loot_id: string; once?: boolean; chestId?: string },
): DmHandoffTurn | null {
  const hotspotId = hotspotIdForLoot(ctx.scene, loot.loot_id)
  if (!hotspotId) return null
  const verb: RadialActionVerb = ctx.scene.hotspots.find((h) => h.id === hotspotId)?.actions.includes("open")
    ? "open"
    : "pick_up"
  const turn = turnFor(ctx, verb, hotspotId)
  if (loot.once !== false) {
    const taken = new Set(turn.request.exploreState?.takenLoot ?? [])
    taken.add(loot.loot_id)
    taken.add(hotspotId)
    turn.request = {
      ...turn.request,
      exploreState: {
        ...turn.request.exploreState,
        takenLoot: [...taken],
      },
    }
  }
  return turn
}

export function buildDoorHandoff(
  ctx: World2dDmContext,
  door: { label?: string; target_map?: string; locked?: boolean },
): DmHandoffTurn | null {
  if (door.locked) return null
  const hotspotId = hotspotIdForDoor(ctx.scene, door.label ?? "", door.target_map)
  if (!hotspotId) return null
  return turnFor(ctx, "go_through", hotspotId)
}

/**
 * Submit through the same explore-turn callback hotspots already use
 * (`onSubmitExploreTurn` → `/api/dm/stream` → `sendPlayerAction({ exploreTurn })`).
 * Failures are not written back as story text.
 */
export async function submitWorld2dDmTurn(
  submit: World2dDmSubmit,
  turn: DmHandoffTurn | null,
): Promise<boolean> {
  if (!turn) return false
  try {
    await submit(turn.request, turn.hint)
    return true
  } catch {
    return false
  }
}

export function npcTalkContextFromIds(input: {
  npcId: string
  mapId: string
  locationId: string
  memory?: unknown
  hotspotId?: string
}): NpcTalkContext {
  return buildNpcTalkContext(input)
}

export function createWorld2dDmHandlers(opts: {
  dmCtx: World2dDmContext
  submit: World2dDmSubmit
  mapId: string
  memory?: unknown
}): {
  onTalk: (npcCtx: NpcTalkContext) => Promise<void>
  onDoor: (door: { label?: string; target_map?: string; locked?: boolean }) => Promise<void>
  onTravel: (t: { label?: string; target_map?: string }) => Promise<void>
  onSign: (text: string) => Promise<void>
  onChest: (loot: { loot_id: string; once?: boolean; chestId?: string } | string) => Promise<void>
  onHotspot: (id: string) => Promise<void>
} {
  const { dmCtx, submit } = opts
  return {
    async onTalk(npcCtx) {
      const filled =
        npcCtx.role && npcCtx.lore
          ? npcCtx
          : buildNpcTalkContext({
              npcId: npcCtx.npc_id,
              mapId: npcCtx.mapId || opts.mapId,
              locationId: npcCtx.locationId || dmCtx.scene.locationId,
              memory: opts.memory,
              hotspotId: npcCtx.hotspotId,
            })
      await submitWorld2dDmTurn(submit, buildTalkHandoff(dmCtx, filled))
    },
    async onDoor(door) {
      await submitWorld2dDmTurn(submit, buildDoorHandoff(dmCtx, door))
    },
    async onTravel(t) {
      await submitWorld2dDmTurn(submit, buildDoorHandoff(dmCtx, { label: t.label, target_map: t.target_map }))
    },
    async onSign(text) {
      await submitWorld2dDmTurn(submit, buildSignHandoff(dmCtx, text))
    },
    async onChest(loot) {
      const payload = typeof loot === "string" ? { loot_id: loot, once: true } : loot
      await submitWorld2dDmTurn(submit, buildChestHandoff(dmCtx, payload))
    },
    async onHotspot(id) {
      await submitWorld2dDmTurn(submit, buildHotspotHandoff(dmCtx, id))
    },
  }
}
