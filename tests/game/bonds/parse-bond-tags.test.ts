import { describe, expect, it } from "vitest"
import { parseDMResponse } from "@/lib/game/response-parser"
import { parseBondTags, stripBondTags } from "@/lib/game/bonds"

describe("bond tags", () => {
  it("parses tags and strips them from visible narration", () => {
    const raw =
      "The wind lifts the lantern. [BOND: ysra_venn | kindness] The dock holds still."
    expect(parseBondTags(raw)).toEqual([{ npcId: "ysra_venn", kind: "kindness" }])
    expect(stripBondTags(raw)).not.toMatch(/BOND/i)
    const parsed = parseDMResponse(raw)
    expect(parsed.narration).not.toMatch(/\[BOND/i)
    expect(parsed.bondEvents).toEqual([{ npcId: "ysra_venn", kind: "kindness" }])
  })
})