export function readLastClientActionId(memory: unknown): string | null {
  if (!memory || typeof memory !== "object" || Array.isArray(memory)) return null
  const value = (memory as { lastClientActionId?: unknown }).lastClientActionId
  return typeof value === "string" && value.trim() ? value.trim() : null
}

export function clientActionAlreadyResolved(input: {
  actionId: string
  lastClientActionId?: string | null
  latestEventType?: string | null
}): boolean {
  const actionId = input.actionId.trim()
  if (!actionId || input.lastClientActionId !== actionId) return false
  return input.latestEventType === "narration" || input.latestEventType === "dice_roll"
}

/** A delayed memory write must not replace a newer client action id. */
export function keepFreshClientActionId(
  freshMemory: unknown,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const freshId = readLastClientActionId(freshMemory)
  if (!freshId) return payload
  return { ...payload, lastClientActionId: freshId }
}
