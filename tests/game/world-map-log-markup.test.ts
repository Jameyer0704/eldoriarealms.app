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
    expect(board).toMatch(/MapDrawerSlot/)
    expect(board).toMatch(/onTravel=\{\(to\) => playSession\.travelTo\(to, "walk"\)\}/)
    expect(read("components/play/map-drawer-slot.tsx")).toMatch(/MapDrawer/)
    expect(read("hooks/use-play-session.ts")).toMatch(/buildMapTravelExploreRequest/)
    expect(board).not.toMatch(/handleSendAction|handleTravel/)

    const tool = read("components/game/tool-panel-body.tsx")
    expect(tool).toMatch(/onPrefillTravel/)
    expect(tool).toMatch(/onLocationSelect=\{onTravel\}/)
    expect(tool).toContain("<TravelGuide")
    expect(tool).toContain("item.player_id === currentPlayer.id")
  })
})
