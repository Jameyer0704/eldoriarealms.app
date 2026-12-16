import { describe, expect, it } from "vitest"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { canvasPosition } from "@/lib/game/world-canvas"
import { travelPrefill } from "@/lib/game/world-map-log"

describe("harbor tavern doorway", () => {
  it("enters the interior in the same save from a tap or a typed action", () => {
    const tapped = harborDoorJourney(travelPrefill("The Lantern & Lark"), "Harbor Docks")
    expect(tapped).toEqual(harborDoorJourney("I enter the tavern.", "Harbor Docks"))
    expect(canvasPosition(tapped!.to)).toEqual({ area: "harbor", id: "tavern" })
    expect(tapped?.narration).toContain("Lamplight")
  })
  it("exits through the same door to Harbor Docks", () => {
    const journey = harborDoorJourney(travelPrefill("Harbor Docks"), "The Lantern & Lark")
    expect(canvasPosition(journey!.to)).toEqual({ area: "harbor", id: "quay" })
  })
  it("does not use the doorway for mentions, remote taverns, or unrelated destinations", () => {
    expect(harborDoorJourney("I ask about the tavern.", "Harbor Docks")).toBeUndefined()
    expect(harborDoorJourney("I enter the tavern.", "Silvergale")).toBeUndefined()
    expect(harborDoorJourney("I go to the Moon Garden.", "Harbor Docks")).toBeUndefined()
  })
})
