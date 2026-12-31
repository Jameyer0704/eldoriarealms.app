import { describe, expect, it, vi } from "vitest"
import {
  mapTravelFailureMessage,
  runMapTravel,
} from "@/lib/game/explore/map-drawer-travel"

const LOCKS = [
  {
    locationId: "loc_lantern_bridge",
    reason: "The road to Rivervale opens after you finish Chapter 2.",
  },
]

describe("map travel gate", () => {
  it("returns the lock reason without sending a turn", async () => {
    const send = vi.fn()
    const result = await runMapTravel({
      locationId: "loc_lantern_bridge",
      currentLocationId: "loc_harbor_docks",
      locks: LOCKS,
      narration: "The quay is quiet.",
      send,
    })
    expect(send).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      ok: false,
      blocked: true,
      message: "The road to Rivervale opens after you finish Chapter 2.",
      narration: "The quay is quiet.",
    })
  })

  it("turns an unconfirmed failure into a retry that keeps the narration", async () => {
    const result = await runMapTravel({
      locationId: "loc_tide_observatory",
      currentLocationId: "loc_harbor_docks",
      narration: "Orren is still waiting under the dome.",
      send: async () => {
        throw new Error("Turn unconfirmed. Check the story for a reply before sending again.")
      },
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).not.toMatch(/Turn unconfirmed/)
    expect(result.message).toMatch(/Retry/)
    expect(result.narration).toBe("Orren is still waiting under the dome.")
    expect(mapTravelFailureMessage("TURN_UNCONFIRMED")).not.toMatch(/Turn unconfirmed/)
  })
})
