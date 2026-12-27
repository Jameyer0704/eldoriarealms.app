import type { GuidanceMode } from "@/lib/game/content/rules-glossary"

export const GUIDANCE_MODES: { id: GuidanceMode; label: string; help: string }[] = [
  {
    id: "story",
    label: "Story",
    help: "Hints stay close. Extra lines explain what to try next. Combat math stays the same.",
  },
  {
    id: "balanced",
    label: "Balanced",
    help: "A short hint the first time something new appears. Combat math stays the same.",
  },
  {
    id: "tactical",
    label: "Tactical",
    help: "Fewer hints. Open Help when you want the rules. Combat math stays the same.",
  },
]

export function parseGuidanceMode(raw: unknown): GuidanceMode {
  if (raw === "story" || raw === "tactical" || raw === "balanced") return raw
  return "balanced"
}

/** Hint frequency only. Never used to change attack, AC, HP, or damage. */
export function hintIntervalMs(mode: GuidanceMode): number {
  if (mode === "story") return 12_000
  if (mode === "tactical") return 90_000
  return 36_000
}

export function extraHintLine(mode: GuidanceMode, stepId: string): string | null {
  if (mode === "tactical") return null
  if (mode === "balanced") {
    if (stepId === "learn_dice") return "Meet or beat the target number."
    return null
  }
  switch (stepId) {
    case "learn_move":
      return "Try WASD, the arrow keys, or a tap on the stones ahead."
    case "learn_talk":
      return "Stand close until Interact appears, then press E."
    case "learn_inspect":
      return "The toll slate sits by the toll house on the bridge."
    case "learn_pickup":
      return "The silver charm hangs near the west stair rail."
    case "learn_journal":
      return "Quests is on the dock. On a wide screen, open the story drawer."
    case "learn_dice":
      return "A d20 plus your bonus needs to meet the DC. A miss still continues."
    case "learn_fight":
      return "Watch AC to see if a hit lands, and HP to see how hurt someone is."
    case "learn_next":
      return "The Flagon is east. The Harbor road is south, downriver."
    default:
      return null
  }
}

export function shouldRepeatHint(mode: GuidanceMode, hintsShown: number): boolean {
  if (mode === "story") return true
  if (mode === "balanced") return hintsShown < 2
  return hintsShown < 1
}
