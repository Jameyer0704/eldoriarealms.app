import { expect, it } from "vitest"
import { readTide, tideStart } from "@/lib/game/tideglass"
import { witnessInterlude } from "@/lib/game/witness-interlude"

const voyage = (side: string, bond: string, extra: string[] = []) =>
  readTide({ version: 1, moves: [side, "align", bond, "hide", ...extra, "court"], die: 8 })!

it("leaves the corner unavailable before the court letter", () => {
  expect(witnessInterlude(tideStart())).toBeUndefined()
})

it.each([
  ["pact", "Tell the truth", "knot", "spectacles"],
  ["defy", "Dispute the hour", "tide", "stars"],
  ["dance", "Take the lead", "captain", "arithmetic"],
])("keeps %s replies distinct for both companions on older saves", (bond, label, ferry, writ) => {
  const ysra = witnessInterlude(voyage("ferry", bond))!
  const orren = witnessInterlude(voyage("writ", bond))!
  expect(ysra.name).toBe("Ysra Venn")
  expect(orren.name).toBe("Orren Vale")
  expect(ysra.choices[0].reply).toContain(ferry)
  expect(orren.choices[0].reply).toContain(writ)
  for (const scene of [ysra, orren]) {
    expect(scene.choices[0].label).toBe(label)
    expect(scene.choices[0].reply).not.toBe(scene.choices[1].reply)
  }
})

it("honors parting after a dance and leaves the original voyage untouched", () => {
  const save = voyage("ferry", "dance", ["bell", "melt", "solo", "break"])
  const before = structuredClone(save)
  const scene = witnessInterlude(save)!
  expect(scene.choices[0].label).toContain("breakfast")
  expect(scene.choices[1].reply).toContain("Rain here")
  expect(witnessInterlude(structuredClone(save))).toEqual(scene)
  expect(save).toEqual(before)
})
