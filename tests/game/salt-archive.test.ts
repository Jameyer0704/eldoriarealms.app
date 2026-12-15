import { describe, it, expect } from "vitest"
import {
  tideView,
  readTide,
  tideStart,
  moveTide,
  courtThreads,
  tideSummary,
} from "@/lib/game/tideglass"
import { courtArrival } from "@/lib/game/court-arrival"

const press = (path: string[], die = 20) =>
  path.reduce((save, id) => {
    const next = moveTide(save, id, () => die)
    expect(next, id).toBeDefined()
    return readTide(JSON.parse(JSON.stringify(next)))!
  }, tideStart())
const start = ["ferry", "align", "dance", "hide", "bell"]
describe("the Salt Archive", () => {
  it.each([
    ["break", "lbm"],
    ["sing", "mlb"],
    ["pay", "bml"],
  ])("follows the %s inscription", (toll, answer) => {
    const door = press([...start, "dive", "share", toll, "archive"])
    const orders = tideView(door).choices
    expect(orders).toHaveLength(6)
    const correct = orders.filter(
      ({ id }) => tideView(moveTide(door, id, () => 0)!).archive?.correct,
    )
    expect(correct.map((o) => o.id)).toEqual([answer])
    const reward = moveTide(door, answer, () => 0)!
    expect(tideView(reward).choices.map((o) => o.id)).toEqual(["mirror", "witness", "shelter"])
    expect(moveTide(reward, "pledge", () => 0)).toBeUndefined()
    expect(readTide({ ...door, moves: [...door.moves, "bbb"] })).toBeUndefined()
  })

  it("can lose both relics, remain rivals and still reach court after a mistake", () => {
    const path = [...start, "melt", "solo", "break", "archive", "mlb"]
    const view = tideView(press(path))
    expect(view.choices.map((o) => o.id)).toEqual(["shelter"])
    expect(readTide({ ...press(path), moves: [...path, "mirror"] })).toBeUndefined()
    const end = press([...path, "shelter", "court"])
    expect(courtArrival(end)?.fallback).toContain("thumbprint")
    expect(courtThreads(end).join(" ")).not.toMatch(/jeweler|clapper|mirror writ/)
  })

  it("consumes only the silver when both items remain, and carries the receipt into court", () => {
    const end = press([...start, "dive", "share", "pay", "archive", "mlb", "pledge", "court"])
    expect(tideView(end)).toMatchObject({ silverPledged: true, spent: false })
    expect(tideSummary(end)).not.toContain("Carries the silver clapper")
    expect(courtThreads(end).join(" ")).toContain("jeweler")
    expect(courtThreads(end)[0]).toContain("receipt")
    expect(courtThreads(end).join(" ")).not.toContain("hold up the silver")
  })

  it("can secure a hearing with the first relic if the dive failed", () => {
    const end = press([...start, "dive", "solo", "pay", "archive", "mlb", "pledge", "court"], 1)
    expect(tideView(end)).toMatchObject({ silver: false, spent: true })
    expect(tideSummary(end)).toContain("deposit the Wakeglass")
    expect(courtThreads(end).join(" ")).not.toContain("jeweler")
  })

  it("honors a season of service without also sending the witness home", () => {
    const end = press([...start, "dive", "share", "sing", "archive", "mlb", "witness", "court"])
    expect(courtThreads(end)[0]).toContain("Ysra Venn")
    expect(tideSummary(end)).toContain("Kept the mirror writ")
    expect(courtArrival(end)?.fallback).toContain("season as a witness")
  })

  it("does not extend a completed second chapter or invent an early Court scene", () => {
    const end = press([...start, "melt", "solo", "break", "court"])
    expect(tideView(end).complete).toBe(true)
    expect(moveTide(end, "archive", () => 1)).toBeUndefined()
    expect(courtArrival(press(start))).toBeUndefined()
  })
})
