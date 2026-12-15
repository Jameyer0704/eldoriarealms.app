import { describe, expect, it } from "vitest"
import { nightMarketOutcome, nightMarketScene } from "@/lib/game/night-market"

describe("Glass Finch night market encounter", () => {
  it("opens distinct authored locations and adult market keeper from each confirmed path", () => {
    const town = nightMarketScene("town")
    const bond = nightMarketScene("bond")
    expect(town.place).toBe("The tide-stairs night market")
    expect(town.npc).toContain("46")
    expect(bond.place).toBe("The lantern-glass arcade")
    expect(bond.npc).toContain("46")
    expect(town.choices.map(({ id }) => id)).toEqual(["listen", "trade"])
    expect(bond.choices.map(({ id }) => id)).toEqual(["listen", "trade"])
  })

  it("gives the two choices different immediate outcomes without asserting saved rewards", () => {
    for (const path of ["town", "bond"] as const) {
      expect(nightMarketOutcome(path, "listen")).not.toBe(nightMarketOutcome(path, "trade"))
    }
    expect(nightMarketOutcome("town", "listen")).toContain("dockhand")
    expect(nightMarketOutcome("bond", "trade")).toContain("second cup")
  })
})
