import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("story direction control", () => {
  it("uses a 16px textarea, 44px chips, and save and clear", () => {
    const panel = read("components/hud/settings-panel.tsx")
    expect(panel).toMatch(/Story Direction/)
    expect(panel).toMatch(/Story direction note/)
    expect(panel).toMatch(/<textarea/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/maxLength=\{240\}/)
    expect(panel).toMatch(/More dialogue/)
    expect(panel).toMatch(/Slow-burn tension/)
    expect(panel).toMatch(/Snappier combat/)
    expect(panel).toMatch(/Cozy & descriptive/)
    expect(panel).toMatch(/min-h-11/)
    expect(panel).toMatch(/>Save</)
    expect(panel).toMatch(/>Clear</)
    expect(panel).toMatch(/savePacingNote/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/initialPacingNote/)
    expect(header).toMatch(/onPacingNoteChange/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/PlaySettingsDrawer/)
    expect(read("components/play/play-drawers.tsx")).toMatch(/GameSettingsPanel/)
  })
})