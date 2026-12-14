import { describe, expect, it } from "vitest"
import { formatLibraryForPrompt, selectLibraryRows } from "@/lib/game/library-retrieve"

describe("library retrieval", () => {
  it("returns cited items and npc, drops unknown ids, caps at eight rows", () => {
    const rows = selectLibraryRows({
      heldItemIds: ["lantern_bullseye", "potion_of_healing", "not_a_real_id"],
      knownPowerIds: [],
      activeQuestId: null,
      doneObjectiveIds: [],
      presentNpcIds: ["kael_rivervale"],
    })
    expect(rows).toHaveLength(3)
    expect(rows.map((r) => r.id).sort()).toEqual(
      ["kael_rivervale", "lantern_bullseye", "potion_of_healing"].sort(),
    )
    expect(rows.some((r) => r.id === "not_a_real_id")).toBe(false)
  })

  it("keeps the prompt block within 1600 characters for eight long rows", () => {
    const rows = selectLibraryRows({
      heldItemIds: [
        "lantern_bullseye",
        "potion_of_healing",
        "healers_kit",
      ],
      knownPowerIds: ["rivervale_bridge_light", "rivervale_ferry_silence"],
      activeQuestId: "rivervale_lantern_debt",
      doneObjectiveIds: [],
      presentNpcIds: ["kael_rivervale", "eldan_miller"],
    })
    expect(rows.length).toBeLessThanOrEqual(8)
    const block = formatLibraryForPrompt(rows)
    expect(block.length).toBeLessThanOrEqual(1600)
    expect(block).toContain("### Library")
  })
})