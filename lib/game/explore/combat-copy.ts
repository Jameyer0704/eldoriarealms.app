/** Exact combat UI copy (explore-mode-spec §5.6). */
export const EXPLORE_COMBAT_COPY = {
  start: "Steel is drawn.",
  yourTurn: "Your turn",
  theirTurn: (name: string) => `${name}'s turn`,
  attack: "Attack",
  cast: "Cast",
  item: "Item",
  dash: "Dash",
  talk: "Talk",
  endTurn: "End turn",
  tooFar: "Too far this turn.",
  noMagic: "You have no magic left for that.",
  victory: "Victory",
  defeat: "You fall…",
  loot: "Take the spoils",
  talkDown: "Try to talk them down",
  catchBreath: "Catch your breath",
} as const