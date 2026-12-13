import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("narration length control", () => {
  it("renders three 44px pills and rolls back", () => {
    const panel = read("components/hud/settings-panel.tsx")
    expect(panel).toMatch(/Narration Length/)
    expect(panel).toMatch(/DM_LENGTH_OPTIONS/)
    expect(panel).toMatch(/option\.label/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/rounded-full/)
    expect(panel).toMatch(/aria-pressed/)
    expect(panel).toMatch(/saveDmLength/)
    expect(panel).toMatch(/setLength\(previous\)/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/initialDmLength/)
    expect(header).toMatch(/onDmLengthChange/)
    expect(header).toMatch(/canEditDmLength/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/initialDmLength=\{storyMemory\?\.dmLength\}/)
    expect(board).toMatch(/onDmLengthChange/)
    expect(board).toMatch(/canEditDmLength=\{initialSession\.owner_user_id === currentPlayer\.user_id\}/)
  })
})