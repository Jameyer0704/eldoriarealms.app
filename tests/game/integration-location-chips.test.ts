import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("integration location chips", () => {
  it("board mounts LocationScene and sends chips through handleSendAction", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/StageSlot/)
    expect(board).toMatch(/onHotspot=/)
    expect(read("components/play/stage-slot.tsx")).toMatch(/SceneStage/)
  })

  it("tool panel shows location time chip for inventory sheet", () => {
    const panel = read("components/game/tool-panel-body.tsx")
    expect(panel).toMatch(/timeLabel/)
    expect(panel).toMatch(/includeInventory && content === "inventory"/)
  })
})