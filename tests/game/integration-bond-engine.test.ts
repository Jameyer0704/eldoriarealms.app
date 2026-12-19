import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { parseDMResponse } from "@/lib/game/response-parser"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("integration bond engine seams", () => {
  it("persist path applies bond tags from parsed events", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/applyBondTagsToMemory/)
    expect(engine).toMatch(/parsed\.bondEvents/)
    expect(engine).toMatch(/persistStoryMemoryAfterTurn/)
  })

  it("strips [BOND] tags from recovered narration", () => {
    const parsed = parseDMResponse("She nods. [BOND: ysra_venn | kindness]")
    expect(parsed.bondEvents).toEqual([{ npcId: "ysra_venn", kind: "kindness" }])
    expect(parsed.narration).not.toMatch(/\[BOND/i)
    expect(parsed.narration).not.toMatch(/ysra_venn \| kindness/)
  })
})