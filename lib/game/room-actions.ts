import type { LocationDef, LocationId, QuestFlag, Room, RoomAction } from "@/lib/game/locations"
import { locationById } from "@/lib/game/locations"
import { hasQuestFlag, isExitRevealed } from "@/lib/game/location-presence"
import { nextTimeLabel, readWorldClock, type WorldClock } from "@/lib/game/world-clock"
import { storyItemById } from "@/lib/content/story-items"
import { inventoryHasStoryItem } from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function readRoomFlags(memory: Record<string, unknown> | null | undefined): Record<string, boolean> {
  if (!memory || !isRecord(memory.roomFlags)) return {}
  const out: Record<string, boolean> = {}
  for (const [key, value] of Object.entries(memory.roomFlags)) {
    if (value) out[key] = true
  }
  return out
}

function actionFlagKey(locationId: LocationId, actionId: string): string {
  return `${locationId}:${actionId}`
}

export function isRoomActionDone(
  memory: Record<string, unknown> | null | undefined,
  locationId: LocationId,
  actionId: string,
): boolean {
  return !!readRoomFlags(memory)[actionFlagKey(locationId, actionId)]
}

function meetsRequirement(
  requires: RoomAction["requires"],
  memory: Record<string, unknown> | null | undefined,
  inventory: readonly InventoryItem[] | undefined,
): boolean {
  if (!requires) return true
  if (typeof requires === "string") return hasQuestFlag(memory, requires)
  return inventoryHasStoryItem(inventory, requires.itemId)
}

export function visibleRoomActions(
  loc: LocationDef,
  memory: Record<string, unknown> | null | undefined,
  inventory?: readonly InventoryItem[],
): RoomAction[] {
  const room: Room = loc.rooms[0]!
  return room.actions.filter((action) => {
    if (action.once && isRoomActionDone(memory, loc.id, action.id)) return false
    return meetsRequirement(action.requires, memory, inventory)
  })
}

export interface VisibleExit {
  to: LocationId
  label: string
  turns: 0 | 1
  locked: boolean
  lockedReason?: QuestFlag
  costLabel: string
}

export function visibleExits(
  loc: LocationDef,
  memory: Record<string, unknown> | null | undefined,
): VisibleExit[] {
  const out: VisibleExit[] = []
  for (const exit of loc.exits) {
    if (!isExitRevealed(exit, memory)) continue
    const locked = !!exit.lockedUntil && !hasQuestFlag(memory, exit.lockedUntil)
    out.push({
      to: exit.to,
      label: exit.label,
      turns: exit.turns,
      locked,
      lockedReason: exit.lockedUntil,
      costLabel: locked ? `${exit.label} · locked` : `${exit.label} · a short walk`,
    })
  }
  return out
}

export const LOCKED_EXIT_MESSAGE = "Not yet. Something still bars the way."

export function waitActionLabel(clock: WorldClock): string {
  return `Wait until ${nextTimeLabel(clock)}`
}

export function buildRoomUiState(input: {
  locationId: LocationId
  memory?: Record<string, unknown> | null
  inventory?: readonly InventoryItem[]
}) {
  const loc = locationById(input.locationId)
  const memory = input.memory ?? null
  const clock = readWorldClock(memory)
  return {
    location: loc,
    clock,
    actions: visibleRoomActions(loc, memory, input.inventory),
    exits: visibleExits(loc, memory),
    waitLabel: waitActionLabel(clock),
    arrivalLine: `You arrive at ${loc.name}.`,
  }
}

export function applyRoomActionReveal(
  memory: Record<string, unknown>,
  locationId: LocationId,
  actionId: string,
  flagToSet?: string,
): Record<string, unknown> {
  const roomFlags = { ...readRoomFlags(memory), [actionFlagKey(locationId, actionId)]: true }
  let next: Record<string, unknown> = { ...memory, roomFlags }
  if (flagToSet) {
    const questFlags = { ...readQuestFlagsRaw(memory), [flagToSet]: true }
    next = { ...next, questFlags }
  }
  return next
}

function readQuestFlagsRaw(memory: Record<string, unknown>): Record<string, boolean> {
  if (!isRecord(memory.questFlags)) return {}
  const out: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(memory.questFlags)) if (v) out[k] = true
  return out
}

export function roomActionSetsQuestFlag(
  loc: LocationDef,
  action: RoomAction,
): string | undefined {
  const effect = action.effect
  if (effect.type !== "reveal_exit") return undefined
  const exit = loc.exits.find((e) => e.to === effect.exitTo)
  return exit?.revealFlag
}

export function requireItemLabel(requires: { itemId: string }): string {
  const item = storyItemById(requires.itemId)
  return item?.name ?? requires.itemId
}