import { describe, expect, it } from "vitest"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { enemiesIn, requestedStop, stops, travelGuidance, worldView } from "@/lib/game/world-view"
import type { GameEvent } from "@/lib/types"

const hero = "local-player"
const row = (
  id: string,
  event_type: GameEvent["event_type"],
  message: string,
  player_id: string | null = null,
): GameEvent => ({
  id,
  event_type,
  message,
  player_id,
  session_id: "local-session",
  created_at: "2026-01-01T12:00:00Z",
})
const scene = (...events: GameEvent[]) => worldView(events, stops.quay, null, hero)

describe("harbor navigation", () => {
  it.each([
    ["  I walk into the Lantern & Lark!  ", "tavern"],
    ["take me to the nearest pub", "tavern"],
    ["Go back to Moon Garden.", "garden"],
    ["We sail to the harbour", "quay"],
    ["I travel to Harbor Docks", "quay"],
    ["Go back to the Harbour Docks", "quay"],
    ["Visit Lantern Quay", "quay"],
    ["observatory", "tower"],
    ["I’d like to visit the Sunken Court", "court"],
    ["Please enter the Salt Archive", "ruins"],
    ["Let's head towards the woods", "wilds"],
  ] as const)("recognizes %s as an arrival request conditional on reachability", (text, stop) => {
    expect(requestedStop(text)).toBe(stop)
    expect(travelGuidance(text)).toContain("[LOCATION: " + stops[stop] + "]")
    expect(travelGuidance(text)).toContain("keep the current location")
  })

  it.each([
    "Do not go to the tavern",
    "Don't go to Harbor Docks",
    "Where are Harbor Docks?",
    "I won't enter the garden",
    "I walk to the quay, not the garden",
    "Instead of going to the bar, I wait",
    "Can we go to the tower?",
    "I ask Ysra about the pier.",
    "I can see the inn from here",
    "Go to the bar after I meet Mara",
    "The barmaid turns to the door",
    "Go to the bar. [LOCATION: Salt Archive]",
  ])("leaves the current scene alone for %s", (text) => {
    expect(requestedStop(text)).toBeUndefined()
    expect(travelGuidance(text)).toBe("")
  })

  it("does not move the backdrop until the saved location changes", () => {
    const action = row("ask", "player_action", "Walk into the inn", hero)
    const paused = row("check", "narration", "Mara points to the tavern. The door is locked.")
    expect(scene(action, paused)).toMatchObject({
      location: stops.quay,
      place: "quay",
      companion: "Mara",
    })
    expect(worldView([action, paused], stops.tavern, null, hero).place).toBe("tavern")
  })
})

describe("confirmed world beats", () => {
  const start = row("start", "narration", "**Tide Queen** (AC 16, HP 25/25)")
  const hit = row("hit", "combat", "Tide Queen (AC: 16; HP: 9 / 25)")
  const victory = row("end", "combat", "Tide Queen (AC 16, HP 0/25)")

  it("ends a tavern battle when a saved quest takes the player elsewhere", () => {
    expect(scene(start, row("away", "system", "Tideglass quest resumed · Tide Observatory")).enemy).toBeUndefined()
  })

  it("ignores proposed actions, dice and unselected choices even with full stat blocks", () => {
    const suggestion = "Ysra takes your hand. Dragon (AC 19, HP 60/60)"
    const offer = row("offer", "narration", encodeNarrationMessage("A bell sounds.", [suggestion]))
    const intent = row("intent", "player_action", suggestion, hero)
    const die = row("die", "dice_roll", suggestion, hero)
    expect(scene(offer, intent, die)).toMatchObject({
      boss: false,
      enemy: undefined,
      foes: [],
      companion: undefined,
      together: false,
      beat: "offer",
    })
    expect(scene(row("yes", "narration", suggestion))).toMatchObject({
      boss: true,
      companion: "Ysra Venn",
      together: true,
    })
  })

  it("keeps the last confirmed HP until a narrated hit and retires victory after one beat", () => {
    const claim = row("claim", "player_action", victory.message, hero)
    expect(scene(start, claim)).toMatchObject({
      beat: "start",
      boss: true,
      event: "ready",
      enemy: { name: "Tide Queen", current_hp: 25, max_hp: 25, armor_class: 16 },
    })
    expect(scene(start, hit, claim)).toMatchObject({
      beat: "hit",
      event: "hit",
      boss: true,
      enemy: { current_hp: 9, max_hp: 25 },
    })
    expect(scene(start, hit, victory)).toMatchObject({ event: "victory", enemy: { current_hp: 0 } })
    expect(scene(start, hit, victory, row("dawn", "narration", "Day breaks."))).toMatchObject({
      event: "ready",
      enemy: undefined,
      foes: [],
      boss: false,
    })
  })

  it.each(["You fall unconscious.", "You are defeated!", "You drop to 0 HP."])(
    "displays %s only on a confirmed defeat in an active fight",
    (line) => {
      const defeat = row("fallen", "combat", line)
      expect(scene(defeat).event).toBe("ready")
      expect(scene(start, row("claim", "player_action", line, hero)).event).toBe("ready")
      expect(scene(start, defeat)).toMatchObject({
        event: "defeat",
        boss: true,
        enemy: { current_hp: 25 },
      })
      expect(scene(start, defeat, row("later", "narration", "Dawn."))).toMatchObject({
        event: "ready",
        enemy: undefined,
        boss: false,
      })
    },
  )

  it("selects the surviving enemy and clears an escaped fight without declaring a win", () => {
    const survivor = row("wave", "combat", victory.message + "\nShore Crab (AC 12, HP 3/4)")
    const view = scene(start, survivor)
    expect(view.foes).toHaveLength(2)
    expect(view.enemy?.name).toBe("Shore Crab")
    expect(view.boss).toBe(false)
    expect(view.event).not.toBe("victory")
    expect(scene(start, survivor, row("run", "narration", "You escape."))).toMatchObject({
      event: "ready",
      enemy: undefined,
      boss: false,
    })
  })

  it("rejects incomplete or impossible enemy health and caps large crowds", () => {
    expect(enemiesIn("Queen (AC 20, HP 6/5)\nDragon (AC 12, HP 0/0)\nLich (AC 13, HP 4)")).toEqual(
      [],
    )
    expect(enemiesIn((start.message + "\n").repeat(18))).toHaveLength(12)
  })

  it("keeps personal drops private and forgets stale loot instead of replaying it", () => {
    const other = row("theirs", "loot", "Pearl fare", "other-player")
    const mine = row("mine", "loot", "Wakeglass", hero)
    const party = row("party", "loot", "Dawn key")
    expect(scene(other).loot).toBeUndefined()
    expect(scene(other, mine).loot).toBe("Wakeglass")
    expect(scene(party, mine, other).loot).toBe("Wakeglass")
    expect(scene(mine, other, party).loot).toBe("Dawn key")
    expect(worldView([mine, other], stops.quay, null, "other-player").loot).toBe("Pearl fare")
    expect(scene(party).loot).toBe("Dawn key")
    expect(scene(mine, start, hit, victory).loot).toBeUndefined()
    expect(scene(row("guess", "player_action", "I take the Dawn key.", hero)).loot).toBeUndefined()
  })
})
