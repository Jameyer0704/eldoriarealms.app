import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("dice luck markup", () => {
  it("renders the luck bar inside the dice panel without removing the roller", () => {
    const panel = read("components/game/dice-panel-content.tsx")
    expect(panel).toMatch(/Campaign Dice Luck/)
    expect(panel).toMatch(/computeCampaignDiceStats/)
    expect(panel).toMatch(/<DiceRoller/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/min-w-0/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    expect(panel).not.toMatch(/generateText|from "@\/lib\/db"/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const tool = read("components/game/tool-panel-body.tsx")
    expect(tool).toMatch(/diceMessages/)
    const board = read("components/game-board.tsx")
    const mounts = board.split("<BoardToolPanels").length - 1
    expect(mounts).toBe(2)
    expect(board).toMatch(/diceMessages=\{events\}/)
    expect(read("components/dice-roller.tsx")).toMatch(/min-h-11 min-w-11/)
    expect(read("lib/game/dice-stats.ts")).not.toMatch(/generateText|from "@\/lib\/db"/)
  })
})