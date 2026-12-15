import { placeLabel, savedPlace } from "@/lib/game/place-label"
import { expect, it } from "vitest"
import { arrivalAt, arrivals, firstPort } from "@/lib/game/arrival"
import { encodeNarrationMessage, playableNarration, splitChoicesFromDmText } from "@/lib/game/dm-choices"
import { STARTER_SCENARIOS } from "@/lib/game/starter-scenarios"
import { backdropFor, realmJourney, stops, travelDestinations, travelGuidance } from "@/lib/game/world-view"
import { travelPrefill } from "@/lib/game/world-map-log"
import { npcDefinitionById } from "@/lib/world/npc-cast"

it("uses class and ancestry to preview a saved scene, not cosmetics", () => {
  expect(firstPort("Wizard", "fae")).toBe("garden")
  expect(firstPort("Wizard", "human")).toBe("tower")
  expect(firstPort("Rogue", "shadowborn")).toBe("tavern")
  expect(firstPort("Fighter", "human")).toBe("quay")
  for (const [port, scene] of Object.entries(arrivals)) {
    expect(arrivalAt(scene.location)).toEqual(scene)
    expect(backdropFor(scene.location)).toBe(port)
    expect(scene.ideas).toHaveLength(3)
  }
})

it("displays Harbor Docks while keeping existing seats and route keys", () => {
  expect(placeLabel(arrivals.quay.location)).toBe("Harbor Docks")
  expect(arrivalAt("Harbor Docks")).toBe(arrivalAt("Lantern Quay"))
  expect(savedPlace("Harbor Docks")).toBe("Lantern Quay")
  expect(savedPlace("Harbor Docks Inn")).toBe("Harbor Docks Inn")
})

it.each(STARTER_SCENARIOS)("travels to $id without a new character", realm => {
  const draft = "I travel to " + realm.location
  expect(realmJourney(draft)?.id).toBe(realm.id)
  expect(travelGuidance(draft)).toContain("[LOCATION: " + realm.location + "]")
  expect(realmJourney("I do not travel to " + realm.location)).toBeUndefined()
})

it.each(travelDestinations)("resolves the editable map draft for $id with a local contact", destination => {
  const action = travelPrefill(destination.location)
  const name = npcDefinitionById(destination.companionId)?.name
  expect(name).toBeTruthy()
  expect(travelGuidance(action)).toContain("[LOCATION: " + destination.location + "]")
  expect(travelGuidance(action)).toContain(name!)
  expect(travelGuidance("Do not " + action)).toBe("")
  expect(travelGuidance(action.slice(0, -1) + "?")).toBe("")
})

it.each([stops.tavern, stops.tower, stops.garden, stops.quay])("links the displayed harbor stop to %s", stop => {
  expect(travelGuidance(travelPrefill(placeLabel(stop)))).toContain("[LOCATION: " + stop + "]")
})

it("makes numbered actions playable in old messages without repeating them", () => {
  const prose = "Miri turns the key."
  const inline = prose + "\n**What do you do?**\n1. Ask Miri\n2. Open the door\n3. Wait"
  const reply = playableNarration(encodeNarrationMessage(inline, ["old fallback"]))
  expect(reply).toEqual({ narration: prose, choices: ["Ask Miri", "Open the door", "Wait"] })
  expect(splitChoicesFromDmText(prose + " 1. Ask Miri 2. Open the door 3. Wait")).toEqual(reply)
})

it("preserves stake prefixes and leaves item lists alone", () => {
  const list = "Your satchel holds:\n1. Amber\n2. Keys\n3. A ribbon"
  expect(playableNarration(list)).toEqual({ narration: list, choices: [] })
  expect(splitChoicesFromDmText("Miri waits.\n[CHOICES]\nrisk: Run\nheart: Stay\nwit: Listen").choices)
    .toEqual(["risk: Run", "heart: Stay", "wit: Listen"])
})
