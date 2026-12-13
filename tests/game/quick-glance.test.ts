import { describe, expect, it } from "vitest"
import { QUICK_GLANCE_CAP, buildQuickGlance, itemPrefill, spellPrefill } from "@/lib/game/quick-glance"

describe("quick glance", () => {
  it("builds the item and spell templates with a trailing space", () => {
    expect(itemPrefill("Lantern")).toBe("I use Lantern to ")
    expect(spellPrefill("Light")).toBe("I cast Light at ")
  })

  it("prefers the active main quest and skips a completed one", () => {
    const model = buildQuickGlance({
      memory: {
        quests: [
          {
            id: "side",
            title: "Side errand",
            kind: "side",
            status: "active",
            objectives: [{ text: "Deliver the letter", done: false }],
          },
          {
            id: "done",
            title: "Finished",
            kind: "main",
            status: "complete",
            objectives: [{ text: "Done already", done: true }],
          },
          {
            id: "main",
            title: "Hollow Crown",
            kind: "main",
            status: "active",
            objectives: [
              { text: "Learn the names", done: false },
              { text: "Later step", done: false },
            ],
          },
        ],
      },
      items: [],
      spells: [],
    })
    expect(model.quest?.title).toBe("Hollow Crown")
    expect(model.quest?.objective).toBe("Learn the names")
    expect(model.quest?.line).toBe("Hollow Crown — Learn the names")
  })

  it("orders equipped items, then consumables, then spells, and caps at 6", () => {
    const items = [
      { id: "rope", item_name: "Rope", item_type: "gear", quantity: 1, is_equipped: false },
      { id: "potion", item_name: "Healing Draught", item_type: "potion", quantity: 2, is_equipped: false },
      { id: "sword", item_name: "Shortsword", item_type: "weapon", quantity: 1, is_equipped: true },
      { id: "empty", item_name: "Empty Flask", item_type: "potion", quantity: 0, is_equipped: false },
    ]
    const spells = ["Light", " light ", "Shield", ""]
    const extra = Array.from({ length: 8 }, (_, index) => ({
      id: `g${index}`,
      item_name: `Gear ${index}`,
      item_type: "gear",
      quantity: 1,
      is_equipped: false,
    }))
    const model = buildQuickGlance({ memory: null, items: [...items, ...extra], spells })
    expect(model.quest).toBeNull()
    expect(model.actions).toHaveLength(QUICK_GLANCE_CAP)
    expect(model.actions[0]).toMatchObject({ id: "sword", kind: "item", prefill: "I use Shortsword to " })
    expect(model.actions[1]).toMatchObject({ id: "potion", prefill: "I use Healing Draught to " })
    expect(model.actions.map((action) => action.id)).not.toContain("empty")
    expect(model.actions.filter((action) => action.kind === "spell").map((action) => action.label)).toEqual(
      expect.arrayContaining(["Light"]),
    )
    expect(model.actions.filter((action) => action.label.toLowerCase() === "light")).toHaveLength(1)
    expect(model.actions.every((action) => action.prefill.endsWith(" "))).toBe(true)
  })

  it("skips null item types, null rows, and non-string quest text", () => {
    const model = buildQuickGlance({
      memory: {
        quests: [
          {
            status: "active",
            kind: "main",
            title: "Road",
            objectives: [{ text: 12 as unknown as string, done: false }],
          },
          null as unknown as { title: string },
        ],
      },
      items: [
        null as unknown as { id: string; item_name: string; item_type: string; quantity: number; is_equipped: boolean },
        { id: "torch", item_name: "Torch", item_type: null as unknown as string, quantity: 1, is_equipped: false },
        { id: "gone", item_name: "Gone", item_type: "potion", quantity: null as unknown as number, is_equipped: true },
      ],
      spells: null as unknown as string[],
    })
    expect(model.quest?.line).toBe("Road — 12")
    expect(model.actions.map((action) => action.id)).toEqual(["torch"])
  })

  it("returns an empty model when nothing is actionable", () => {
    expect(buildQuickGlance({ memory: { quests: [] }, items: [], spells: [42, "   "] })).toEqual({
      quest: null,
      actions: [],
    })
  })
})