import { describe, expect, it } from "vitest"
import { quayAccount } from "@/components/game/quay-interlude"
import { tideStart, type TideSave } from "@/lib/game/tideglass"

const opening = (choice: "ferry" | "writ"): TideSave => ({
  ...tideStart(),
  moves: [choice, "trade", "pact"],
})

describe("Mara's optional Lantern Quay account", () => {
  it("changes both answers to reflect the saved crossing", () => {
    expect(quayAccount(opening("ferry"), "ferry")).toContain("empty berths")
    expect(quayAccount(opening("writ"), "ferry")).toContain("waiting beneath the customs lamps")
    expect(quayAccount(opening("ferry"), "register")).toContain("ferry cleat")
    expect(quayAccount(opening("writ"), "register")).toContain("red sealing wax")
  })

  it("keeps the encounter replayable and read-only", () => {
    const save = opening("ferry")
    const before = structuredClone(save)
    const first = quayAccount(save, "ferry")
    const second = quayAccount(save, "register")
    expect(quayAccount(save, "ferry")).toBe(first)
    expect(second).not.toBe(first)
    expect(save).toEqual(before)
  })
})

it("follows the actual lens result on either side of the roll threshold", () => {
  const roll = (path: "ferry" | "writ", die: number) =>
    quayAccount({ version: 1, moves: [path, "align", "dance"], die }, "register")
  expect(roll("ferry", 8)).toContain("signature casts a shadow")
  expect(roll("ferry", 9)).toContain("twelve names")
  expect(roll("writ", 6)).toContain("can’t swear")
  expect(roll("writ", 7)).toContain("twelve recovered names")
})
