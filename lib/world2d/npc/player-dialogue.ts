import type { NpcTalkContext } from "./context"

/** Authored choice containers use this instruction as a placeholder, not as spoken dialogue. */
export function isDialogueInstruction(text: unknown): boolean {
  return (
    typeof text === "string" &&
    /^\s*\(?\s*(Options offered when the beat is quiet or rising|Choose how to answer\.)/i.test(
      text,
    )
  )
}

/** Only a player-facing line may be rendered or sent as the NPC's greeting. */
export function playerDialogueText(value: unknown, context?: NpcTalkContext | null): string | null {
  if (typeof value !== "string" || !value.trim() || isDialogueInstruction(value)) return null
  if (context) {
    const normalized = value.trim().toLowerCase()
    const hidden = [context.lore, context.persona, ...(context.memoryLines ?? [])]
    if (hidden.some((item) => typeof item === "string" && item.trim().toLowerCase() === normalized))
      return null
  }
  return value
}
