import { describe, expect, it } from "vitest"
import {
  LOCKED_EXIT_MESSAGE,
  visibleExits,
  visibleRoomActions,
  waitActionLabel,
} from "@/lib/game/room-actions"
import { locationById } from "@/lib/game/locations"
import { readWorldClock } from "@/lib/game/world-clock"

describe("room actions and exits", () => {
  const archive = locationById("loc_salt_archive")
  const memory = { questFlags: { grove_found: true } }

  it("omits hidden exits until revealed", () => {
    const garden = locationById("loc_moon_garden")
    const hidden = visibleExits(garden, null)
    expect(hidden.some((e) => e.to === "loc_moonpetal_grove")).toBe(false)
    const shown = visibleExits(garden, memory)
    expect(shown.some((e) => e.to === "loc_moonpetal_grove")).toBe(true)
  })

  it("marks sealed archive stacks locked without archive_key", () => {
    const locked = visibleExits(archive, null)
    expect(locked).toHaveLength(1)
    const actions = visibleRoomActions(archive, null)
    expect(actions.some((a) => a.id === "sealed_search")).toBe(false)
  })

  it("exposes wait until next time label", () => {
    const clock = readWorldClock({ clock: { day: 1, time: "dusk" } })
    expect(waitActionLabel(clock)).toBe("Wait until Night")
  })

  it("uses locked copy constant", () => {
    expect(LOCKED_EXIT_MESSAGE).toBe("Not yet. Something still bars the way.")
  })
})