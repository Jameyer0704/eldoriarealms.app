import type { LearnControlScheme } from "./types"

export interface ControlBinding {
  action: string
  keyboard: string
  gamepad: string
  touch: string
}

export const PLAY_CONTROLS: ControlBinding[] = [
  {
    action: "Move",
    keyboard: "WASD or arrow keys",
    gamepad: "Left stick or D-pad",
    touch: "Virtual stick, or tap a tile",
  },
  {
    action: "Interact / talk / inspect",
    keyboard: "E",
    gamepad: "A / Cross",
    touch: "Interact button",
  },
  {
    action: "Open journal / quests",
    keyboard: "Quests on the dock, or the story drawer",
    gamepad: "View / Share, then Quests",
    touch: "Quests on the bottom dock",
  },
  {
    action: "Rules glossary",
    keyboard: "G, or the Help button",
    gamepad: "Help, then Glossary",
    touch: "Help, then Glossary",
  },
  {
    action: "Dismiss a tip",
    keyboard: "Escape or Got it",
    gamepad: "B / Circle",
    touch: "Got it",
  },
]

export function controlsForScheme(scheme: LearnControlScheme): { action: string; binding: string }[] {
  return PLAY_CONTROLS.map((row) => ({
    action: row.action,
    binding: row[scheme],
  }))
}
