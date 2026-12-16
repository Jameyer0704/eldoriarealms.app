import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("world map log markup", () => {
  it("wires discovered places and composer prefill", () => {
    const map = read("components/world-map.tsx")
    expect(map).toMatch(/Discovered Places/)
    expect(map).toMatch(/Travel to /)
    expect(map).toMatch(/min-h-\[44px\]/)
    expect(map).toMatch(/whitespace-normal/)
    expect(map).toMatch(/break-words/)
    expect(map).toMatch(/onPrefillTravel/)
    expect(map).toMatch(/onLocationSelect\(selectedLocation\.name\)/)
    expect(map).not.toMatch(/handleSendAction|\/api\/dm/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/prefillComposer/)
    expect(board).toMatch(/onCloseAutoFocus/)
    expect(board).toMatch(/focusComposerAfterPanelClose/)
    expect(board).toMatch(/buildDiscoveredLocations/)
    expect(board).toMatch(/travelPrefill/)
    expect(board.match(/onTravel=\{prefillComposer\}/g)).toHaveLength(2)
    expect(board).toContain("travel={initialSession.max_players === 1 ? prefillComposer")
    expect(board).toContain("if (mapBlocked) return")
    expect(board).toContain("travelPrefillDisabled || !!playerAction")
    const prefillIdx = board.indexOf("const prefillComposer")
    expect(prefillIdx).toBeGreaterThan(0)
    const slice = board.slice(prefillIdx, prefillIdx + 900)
    expect(slice).toMatch(/travelPrefill/)
    expect(slice).toMatch(/setPlayerAction/)
    expect(slice).not.toMatch(/handleSendAction|handleTravel/)

    const tool = read("components/game/tool-panel-body.tsx")
    expect(tool).toMatch(/onPrefillTravel/)
    expect(tool).toMatch(/onLocationSelect=\{onTravel\}/)
    expect(tool).toContain("<TravelGuide")
    expect(tool).toContain("item.player_id === currentPlayer.id")
  })
})
