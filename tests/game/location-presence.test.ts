import { describe, expect, it } from "vitest"
import { presentNpcIds } from "@/lib/game/location-presence"
import type { TimeOfDay } from "@/lib/game/world-clock"

const times: TimeOfDay[] = ["dawn", "morning", "afternoon", "dusk", "night"]

describe("location presence", () => {
  it("matches harbor schedule by time bucket", () => {
    expect(presentNpcIds("loc_harbor_docks", "dawn", null)).toEqual(["ysra_venn"])
    expect(presentNpcIds("loc_harbor_docks", "dusk", null)).toEqual(["ysra_venn", "orren_vale"])
    expect(presentNpcIds("loc_harbor_docks", "night", null)).toEqual(["orren_vale"])
  })

  it("removes npcs when quest absent flags are set", () => {
    // no absent flags on harbor — use moon garden night spark gate
    const night = presentNpcIds("loc_moon_garden", "night", null, { ysra_venn: "friend" })
    expect(night).toEqual(["orren_vale"])
    const spark = presentNpcIds("loc_moon_garden", "night", null, { ysra_venn: "spark" })
    expect(spark).toContain("ysra_venn")
  })

  it.each(times)("returns an array for lantern lark at %s", (time) => {
    const ids = presentNpcIds("loc_lantern_lark", time, null)
    expect(Array.isArray(ids)).toBe(true)
    if (time !== "dusk") expect(ids).toEqual(["miri_lark"])
    else expect(ids).toContain("miri_lark")
  })
})