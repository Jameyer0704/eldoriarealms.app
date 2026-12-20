import { describe, expect, it } from "vitest"
import { choiceIndex, commandText } from "@/lib/game/action-commands"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { matchHotspotCommand, radialActionLabel } from "@/lib/game/explore/radial-actions"
import { wrenExploreKeyToLayerStem } from "@/lib/game/explore/scene-layer-paths"
import { hotspotTargetKind, markerPositions } from "@/lib/game/explore/hotspot-target"

const scenes = Object.values(serializeExploreScenesPack())
const docks = scenes.find((s) => s.locationId === "loc-harbor-docks")!

describe("whole commands only", () => {
  it("accepts visible dialogue text and current one-based choice numbers", () => {
    const choices = ["Take her hand.", "Wait here"]
    for (const text of [
      "1",
      "choose 1",
      "OPTION 1",
      "/choice 1",
      "Take her hand",
      "I take her hand.",
    ]) {
      expect(choiceIndex(text, choices)).toBe(0)
    }
    for (const text of [
      "0",
      "choose 3",
      "I won't take her hand.",
      "If I take her hand, what next?",
      "Wait here and listen",
    ]) {
      expect(choiceIndex(text, choices)).toBe(-1)
    }
    expect(choiceIndex("1", [])).toBe(-1)
    expect(commandText(" /TALK   to O’Neill! ")).toBe("talk to o'neill")
  })

  it("resolves every menu label, raw verb and player sentence to the same authored action", () => {
    let count = 0
    for (const scene of scenes) {
      for (const hotspot of scene.hotspots) {
        for (const verb of hotspot.actions) {
          const sentence = buildExploreCanonicalSentence(
            scene,
            {
              id: "a",
              sessionId: "s",
              clientTurn: 0,
              source: "radial",
              verb,
              target: { kind: hotspotTargetKind(hotspot), id: hotspot.id },
            },
            hotspot,
          )
          for (const command of [
            sentence,
            radialActionLabel(verb) + " " + hotspot.label,
            "/" + verb + " " + hotspot.id,
          ]) {
            expect(matchHotspotCommand(command, scene.hotspots), command).toEqual({ hotspot, verb })
          }
          expect(matchHotspotCommand(radialActionLabel(verb), scene.hotspots, hotspot)).toEqual({
            hotspot,
            verb,
          })
          count++
        }
      }
    }
    expect(count).toBeGreaterThan(30)
  })

  it("only offers visible actions, requires a unique target and leaves prose alone", () => {
    const first = {
      ...docks.hotspots[0]!,
      type: "npc" as const,
      label: "Ysra Venn",
      actions: ["talk" as const],
    }
    const second = { ...first, label: "Ysra Vane", id: "hs-other", refId: "other" }
    expect(matchHotspotCommand("I talk to Ysra.", [first])).toEqual({
      hotspot: first,
      verb: "talk",
    })
    expect(matchHotspotCommand("talk to ysra", [first, second])).toHaveProperty("error")
    expect(matchHotspotCommand("inspect #1", [first])).toHaveProperty("error")
    expect(matchHotspotCommand("actions 2", [first, second])).toEqual({ hotspot: second })
    expect(matchHotspotCommand("walk to Ysra Venn", [first])).toEqual({ hotspot: first })
    for (const text of [
      "I won't talk to Ysra.",
      "talk to Ysra and wait",
      "talk to Ysra?",
      "attack",
      "1",
    ]) {
      expect(matchHotspotCommand(text, [first])).toBeUndefined()
    }
    expect(matchHotspotCommand("talk to Ysra", [], first)).toBeUndefined()
  })

  it("uses a real foreground layer at the current time of day for the board scenes", () => {
    expect(wrenExploreKeyToLayerStem("TODO:location-lantern-and-lark-dusk-fg", "fg", "day")).toBe(
      "location-lantern-and-lark-day-fg",
    )
  })
})

it("keeps every 44px marker clickable on crowded scenes without changing walk destinations", () => {
  for (const { hotspots } of scenes) {
    const points = markerPositions(hotspots, 544, 304)
    expect(points).toHaveLength(hotspots.length)
    for (const [i, point] of points.entries()) {
      expect(point.x).toBeGreaterThanOrEqual(22)
      expect(point.y).toBeGreaterThanOrEqual(22)
      expect(point.x).toBeLessThanOrEqual(544 - 22)
      expect(point.y).toBeLessThanOrEqual(304 - 22)
      for (const prior of points.slice(0, i)) {
        expect(
          Math.max(Math.abs(point.x - prior.x), Math.abs(point.y - prior.y)),
        ).toBeGreaterThanOrEqual(44)
      }
    }
  }
})
