import { expect, it } from "vitest"
import { buildReaderJournal } from "@/lib/game/adventure-journal"
import { parseDMResponse } from "@/lib/game/response-parser"
import { savedScene } from "@/lib/game/saved-scene"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildDiscoveredLocations, travelPrefill } from "@/lib/game/world-map-log"
import { stops, travelGuidance } from "@/lib/game/world-view"

function beforeTravel() {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.scene.where = stops.quay
  memory.scene.present = ["Ysra Venn"]
  memory.places = [stops.quay, "Harbor Docks"]
  return memory
}

it.each(["I want to go to the bar", travelPrefill(stops.tavern)])("recovers a confirmed %s over a delayed summary", action => {
  const memory = beforeTravel()
  expect(travelGuidance(action)).toContain("[LOCATION: The Lantern & Lark]")
  const result = parseDMResponse("You arrive at the bar. [LOCATION: The Lantern & Lark]")
  const reopened = JSON.parse(JSON.stringify({ memory, location: result.newLocation }))
  const projected = savedScene(reopened.memory, reopened.location, 1)
  expect(projected.scene.where).toBe(stops.tavern)
  expect(projected.scene.present).toEqual([])
  expect(buildDiscoveredLocations({ memory: projected }).find(p => p.current)?.name).toBe(stops.tavern)
  expect(buildReaderJournal(projected).places.map(p => p.name)).toEqual([stops.tavern, "Harbor Docks"])
  expect(reopened.memory).toEqual(memory)
})

it("keeps the old stop on a blocked move and leaves shared scenes intact", () => {
  const memory = beforeTravel()
  const result = parseDMResponse("A locked gate blocks your route.")
  const projected = savedScene(memory, result.newLocation ?? stops.quay, 1)
  expect(projected.scene.where).toBe("Harbor Docks")
  expect(projected.scene.present).toEqual(["Ysra Venn"])
  expect(savedScene(memory, stops.tavern, 4)).toBe(memory)
  expect(savedScene(memory, undefined, 1)).toBe(memory)
})
