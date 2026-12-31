import fs from "node:fs"

const PLAY_SOURCES = [
  "components/game-board.tsx",
  "hooks/use-play-session.ts",
  "components/play/play-story-column.tsx",
  "components/play/play-composer.tsx",
  "components/play/play-drawers.tsx",
  "components/play/stage-slot.tsx",
  "components/play/map-drawer-slot.tsx",
  "components/play/play-upgrade-sheet.tsx",
  "components/play/npc-dialogue-overlay.tsx",
  "components/shell/game-shell.tsx",
  "components/game-room.tsx",
]

/** Combined play-shell source after the GameBoard cutover. */
export function readPlaySource(): string {
  return PLAY_SOURCES.map((rel) => fs.readFileSync(rel, "utf8")).join("\n")
}
