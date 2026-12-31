import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  buildWorld2dHotspotRequest,
  findWorld2dHotspot,
  hintForHotspotAction,
  verbForWorld2dHotspot,
  world2dInteractVerb,
  type World2dDmContext,
} from "@/lib/world2d/dm-handoff"
import {
  canonicalHotspotId,
  canonicalNpcId,
  hotspotIdForCanonicalNpc,
  hotspotIdsEquivalent,
  npcIdsEquivalent,
} from "@/lib/world2d/hotspot-ids"
import { buildNpcTalkContext, type NpcTalkContext } from "@/lib/world2d/npc/context"
import { INTERACT_MISS, resolveWorld2dHotspot, resolveWorld2dNpcTalk } from "@/lib/world2d/interact/resolve"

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
    const hit = findWorld2dHotspot(scene, explicit)
    if (hit) return hit.id
  }
  const wantNpc = canonicalNpcId(npcId)
  const wantHotspot = hotspotIdForCanonicalNpc(wantNpc)
  const hit = sceneHotspots(scene).find((h) => {
    if (h.type !== "npc") return false
    if (h.refId && npcIdsEquivalent(h.refId, wantNpc)) return true
    if (npcIdsEquivalent(h.id, wantNpc)) return true
    return hotspotIdsEquivalent(h.id, wantHotspot)
  })
  return hit?.id ?? findWorld2dHotspot(scene, wantHotspot)?.id ?? null
}

export function hotspotIdForLoot(scene: ExploreScene, lootId: string): string | null {
  const hit = sceneHotspots(scene).find((h) => {
    if (hotspotIdsEquivalent(h.id, lootId) || h.refId === lootId) return true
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

export function hotspotIdForDoor(
  scene: ExploreScene,
  label: string,
  targetMap?: string,
  explicit?: string,
): string | null {
  if (explicit) {
    const hit = findWorld2dHotspot(scene, explicit)
    if (hit) return hit.id
  }
  const hit = sceneHotspots(scene).find((h) => {
    if (h.type !== "door") return false
    if (targetMap && (h.refId?.includes(targetMap) || h.id.includes(targetMap.replace(/^loc-/, "")))) return true
    if (label && h.label.toLowerCase() === label.toLowerCase()) return true
    return false
  })
  return hit?.id ?? null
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
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
): DmHandoffTurn | null {
  const resolved = resolveWorld2dNpcTalk(
    npcCtx.npc_id,
    ctx.scene,
    pack,
    npcCtx.hotspotId,
    npcCtx.locationId,
  )
  const hotspotId =
    resolved?.hotspotId ?? hotspotIdForNpc(ctx.scene, canonicalNpcId(npcCtx.npc_id), npcCtx.hotspotId)
  if (!hotspotId) return null
  const sceneCtx = resolved ? { ...ctx, scene: resolved.scene } : ctx
  const turn = turnFor(sceneCtx, "talk", hotspotId)
  const quest = npcCtx.activeQuest ? ` Quest: ${npcCtx.activeQuest.title}.` : ""
  turn.hint = `I talk to ${npcCtx.name} (${npcCtx.role}) at ${npcCtx.locationName} on ${npcCtx.mapId}.${quest}`
  return turn
}

export function buildHotspotHandoff(ctx: World2dDmContext, hotspotId: string): DmHandoffTurn {
  const hs = findWorld2dHotspot(ctx.scene, hotspotId)
  const useVerb = verbForWorld2dHotspot(ctx.scene, hs?.id ?? hotspotId)
  return turnFor(ctx, useVerb, hs?.id ?? canonicalHotspotId(hotspotId))
}

export function buildSignHandoff(ctx: World2dDmContext, text: string): DmHandoffTurn | null {
  const hotspotId = hotspotIdForSign(ctx.scene, text)
  if (!hotspotId) return null
  const turn = turnFor(ctx, world2dInteractVerb("read"), hotspotId)
  if (text.trim()) turn.hint = `I read the sign: ${text.trim()}`
  return turn
}

export function buildChestHandoff(
  ctx: World2dDmContext,
  loot: { loot_id: string; once?: boolean; chestId?: string },
): DmHandoffTurn | null {
  const hotspotId = hotspotIdForLoot(ctx.scene, loot.loot_id)
  if (!hotspotId) return null
  const hotspot = findWorld2dHotspot(ctx.scene, hotspotId)
  const verb: RadialActionVerb = hotspot?.actions.includes("open")
    ? "open"
    : hotspot?.defaultAction === "pick_up" || hotspot?.actions.includes("pick_up")
      ? "pick_up"
      : "open"
  return turnFor(ctx, verb, hotspotId)
}

export function buildDoorHandoff(
  ctx: World2dDmContext,
  door: { label?: string; target_map?: string; locked?: boolean; hotspotId?: string },
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
): DmHandoffTurn | null {
  if (door.locked) return null
  if (door.hotspotId) {
    const resolved = resolveWorld2dHotspot(door.hotspotId, ctx.scene, pack)
    if (resolved) return turnFor({ ...ctx, scene: resolved.scene }, world2dInteractVerb("go_through"), resolved.hotspotId)
  }
  const hotspotId = hotspotIdForDoor(ctx.scene, door.label ?? "", door.target_map, door.hotspotId)
  if (hotspotId) return turnFor(ctx, world2dInteractVerb("go_through"), hotspotId)
  if (pack) {
    const scenes = pack instanceof Map ? [...pack.values()] : Object.values(pack)
    for (const scene of scenes) {
      if (scene.locationId === ctx.scene.locationId) continue
      const hit = hotspotIdForDoor(scene, door.label ?? "", door.target_map, door.hotspotId)
      if (hit) return turnFor({ ...ctx, scene }, world2dInteractVerb("go_through"), hit)
    }
  }
  return null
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
  scenes?: Record<string, ExploreScene> | Map<string, ExploreScene>
  onMiss?: (message: string) => void
}): {
  onTalk: (npcCtx: NpcTalkContext) => Promise<void>
  onDoor: (door: { label?: string; target_map?: string; locked?: boolean; hotspotId?: string }) => Promise<void>
  onTravel: (t: { label?: string; target_map?: string; hotspotId?: string }) => Promise<void>
  onSign: (text: string) => Promise<void>
  onChest: (loot: { loot_id: string; once?: boolean; chestId?: string } | string) => Promise<boolean>
  onHotspot: (id: string) => Promise<void>
} {
  const { dmCtx, submit } = opts
  const miss = (message: string) => {
    opts.onMiss?.(message)
  }
  return {
    async onTalk(npcCtx) {
      const filled =
        npcCtx.role && npcCtx.lore
          ? npcCtx
          : buildNpcTalkContext({
              npcId: canonicalNpcId(npcCtx.npc_id),
              mapId: npcCtx.mapId || opts.mapId,
              locationId: npcCtx.locationId || dmCtx.scene.locationId,
              memory: opts.memory,
              hotspotId: npcCtx.hotspotId,
            })
      const turn = buildTalkHandoff(dmCtx, filled, opts.scenes)
      if (!turn) {
        miss(INTERACT_MISS.talk)
        return
      }
      if (npcCtx.authoredGreeting) {
        turn.request = { ...turn.request, authoredGreetingId: npcCtx.authoredGreeting.id }
      }
      await submitWorld2dDmTurn(submit, turn)
    },
    async onDoor(door) {
      const turn = buildDoorHandoff(dmCtx, door, opts.scenes)
      if (!turn) {
        miss(INTERACT_MISS.door)
        return
      }
      await submitWorld2dDmTurn(submit, turn)
    },
    async onTravel(t) {
      const turn = buildDoorHandoff(
        dmCtx,
        { label: t.label, target_map: t.target_map, hotspotId: t.hotspotId },
        opts.scenes,
      )
      if (!turn) {
        miss(INTERACT_MISS.travel)
        return
      }
      await submitWorld2dDmTurn(submit, turn)
    },
    async onSign(text) {
      await submitWorld2dDmTurn(submit, buildSignHandoff(dmCtx, text))
    },
    async onChest(loot) {
      const payload = typeof loot === "string" ? { loot_id: loot, once: true } : loot
      return submitWorld2dDmTurn(submit, buildChestHandoff(dmCtx, payload))
    },
    async onHotspot(id) {
      const resolved = resolveWorld2dHotspot(id, dmCtx.scene, opts.scenes)
      if (!resolved) {
        miss(INTERACT_MISS.hotspot)
        return
      }
      await submitWorld2dDmTurn(
        submit,
        buildHotspotHandoff({ ...dmCtx, scene: resolved.scene }, resolved.hotspotId),
      )
    },
  }
}
