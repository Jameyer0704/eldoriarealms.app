import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"
import type { Exit, Hotspot, InteractTarget } from "@/lib/world3d/types"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"

export type WorldInteractCommand =
  | { kind: "talk"; talk: StageTalkTarget }
  | { kind: "hotspot"; hotspot: ExploreHotspot; verb?: ExploreHotspot["defaultAction"] }
  | { kind: "travel"; toLocationId: LocationId; exit: Exit }
  | { kind: "combat" }
  | { kind: "locked"; reason: string }
  | { kind: "ignore" }

function talkFromHotspot(hotspot: ExploreHotspot, talk: StageTalkTarget[]): StageTalkTarget {
  return (
    talk.find((row) => row.hotspotId === hotspot.id) ?? {
      hotspotId: hotspot.id,
      npcId: hotspot.refId ?? hotspot.id,
      name: hotspot.label,
    }
  )
}

function exploreHotspot(
  scene: ExploreScene | undefined,
  id: string,
  refId?: string,
): ExploreHotspot | undefined {
  if (!scene) return undefined
  return (
    scene.hotspots.find((row) => row.id === id) ??
    (refId ? scene.hotspots.find((row) => row.refId === refId) : undefined)
  )
}

function lockedReason(hotspot: ExploreHotspot | undefined): string | null {
  const reason = hotspot?.lockedWhen && "reason" in hotspot.lockedWhen ? hotspot.lockedWhen.reason : null
  return typeof reason === "string" && reason.trim() ? reason : hotspot?.lockedWhen ? "That path is closed for now." : null
}

function travelCommand(scene: ExploreScene | undefined, exit: Exit): WorldInteractCommand {
  const door = exploreHotspot(scene, exit.id)
  const locked = lockedReason(door)
  if (locked) return { kind: "locked", reason: locked }
  const toLocationId = resolveLocationId(exit.toLocationId)
  if (!toLocationId) return { kind: "ignore" }
  if (door) return { kind: "hotspot", hotspot: door, verb: "go_through" }
  return { kind: "travel", toLocationId, exit }
}

function commandFromHotspot(
  hotspot: Hotspot,
  scene: ExploreScene | undefined,
  talk: StageTalkTarget[],
): WorldInteractCommand {
  const authored = exploreHotspot(scene, hotspot.id, hotspot.refId)
  const locked = lockedReason(authored)
  if (locked) return { kind: "locked", reason: locked }
  if (hotspot.kind === "npc" || authored?.type === "npc") {
    return {
      kind: "talk",
      talk: authored
        ? talkFromHotspot(authored, talk)
        : { hotspotId: hotspot.id, npcId: hotspot.refId, name: hotspot.label },
    }
  }
  if (hotspot.kind === "door" || authored?.type === "door") {
    const exit = scene?.exits.find((row) => row.hotspotId === (authored?.id ?? hotspot.id))
    if (exit) {
      return travelCommand(scene, {
        id: exit.hotspotId,
        toLocationId: exit.to,
        label: exit.label,
        position: hotspot.position,
        radius: hotspot.radius,
      })
    }
  }
  if (authored?.type === "enemy" || authored?.defaultAction === "attack") return { kind: "combat" }
  if (authored) {
    const verb =
      hotspot.kind === "item" ? "pick_up" : hotspot.kind === "examine" ? "inspect" : authored.defaultAction
    return { kind: "hotspot", hotspot: authored, verb }
  }
  return { kind: "ignore" }
}

export function routeWorldInteract(input: {
  target: InteractTarget
  scene: ExploreScene | undefined
  talk: StageTalkTarget[]
}): WorldInteractCommand {
  const { target, scene, talk } = input
  if (target.type === "exit") return travelCommand(scene, target.exit)
  if (target.type === "actor") {
    if (target.actor.kind === "enemy") return { kind: "combat" }
    if (target.actor.kind === "npc") {
      const actorKey = target.actor.id.replaceAll("-", "_").toLowerCase()
      const match =
        talk.find((row) => row.npcId.replaceAll("-", "_").toLowerCase() === actorKey) ??
        talk.find((row) => row.name.trim().toLowerCase() === target.actor.displayName.trim().toLowerCase()) ??
        talk.find((row) => row.hotspotId === target.actor.id)
      if (!match) return { kind: "ignore" }
      return { kind: "talk", talk: match }
    }
    return { kind: "ignore" }
  }
  return commandFromHotspot(target.hotspot, scene, talk)
}

export function interactTargetFromStageId(input: {
  hotspotId: string
  scene: ExploreScene | undefined
  talk: StageTalkTarget[]
  levelHotspots: Hotspot[]
  exits: Exit[]
}): InteractTarget | null {
  if (input.hotspotId.startsWith("fight-")) {
    return {
      type: "actor",
      actor: {
        id: input.hotspotId.slice("fight-".length),
        kind: "enemy",
        modelId: input.hotspotId.slice("fight-".length),
        displayName: input.hotspotId.slice("fight-".length),
        position: [0, 0, 0],
      },
    }
  }
  const exit = input.exits.find((row) => row.id === input.hotspotId)
  if (exit) return { type: "exit", exit }
  const talk = input.talk.find((row) => row.hotspotId === input.hotspotId)
  if (talk) {
    return {
      type: "hotspot",
      hotspot: {
        id: talk.hotspotId,
        kind: "npc",
        refId: talk.npcId,
        label: talk.name,
        position: [0, 0, 0],
        radius: 1.2,
      },
    }
  }
  const hotspot = input.levelHotspots.find((row) => row.id === input.hotspotId)
  if (hotspot) return { type: "hotspot", hotspot }
  const authored = exploreHotspot(input.scene, input.hotspotId)
  if (!authored) return null
  return {
    type: "hotspot",
    hotspot: {
      id: authored.id,
      kind: authored.type === "npc" ? "npc" : authored.type === "loot" ? "item" : authored.type === "door" ? "door" : "examine",
      refId: authored.refId ?? authored.id,
      label: authored.label,
      position: [0, 0, 0],
      radius: 1.2,
    },
  }
}
