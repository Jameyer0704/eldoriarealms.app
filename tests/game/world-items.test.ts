// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { CourtProgress } from "@/components/game/court-progress"
import { WorldCompanion, WorldItem } from "@/components/game/world-props"
import { InventoryPanel } from "@/components/hud/inventory-panel"
import { beginCourt, type CourtRecord } from "@/lib/game/court-record"
import { moveTide, readTide, type TideSave } from "@/lib/game/tideglass"
import { outingCode, type OutingAction } from "@/lib/game/harbor-outing"
import type { InventoryItem } from "@/lib/types"

it("maps painted portraits and all inventory cells while retaining name fallbacks", () => {
  const render = (component: typeof WorldItem, name: string) =>
    renderToStaticMarkup(React.createElement(component, { name }))
  const cast = [["Kael Thornmantle", "kael_rivervale"], ["Seraphine DuMont", "sera_llerivalen"], ["Lyra Moonwhisper", "lyra_silvergale"]]
  cast.forEach((names, index) => {
    for (const name of names) expect(render(WorldCompanion, name)).toContain(`viewBox="${index * 512} 0 512 512"`)
  })
  const items = [
    "Bronze bell", "Leaf", "Quill", "Wakeglass", "Seal of the Ninth Bell", "Silver clapper",
    "Mirror writ", "Signature plate", "Key impression", "Lens", "Dawn key", "Moon key",
    "Blossom", "Starling charm", "Pearl fare", "Finch", "Healing potion", "Book",
    "Jewel", "Lantern", "Backpack", "Armor", "Shield", "Blade",
    "Bow", "Staff", "Hammer", "Cloak", "Rope", "Lute",
    "Bread", "Teacup", "Mug", "Coin", "Antitoxin", "Vial",
  ]
  items.forEach((name, index) => {
    expect(render(WorldItem, name), name).toContain(`background-position:${(index % 6) * 20}% ${Math.floor(index / 6) * 20}%`)
  })
  expect(render(WorldItem, "Wax seal")).toEqual(render(WorldItem, items[4]))
  expect(render(WorldItem, "Uncatalogued curiosity")).toEqual(render(WorldItem, "Backpack"))
  expect(render(WorldCompanion, "Kael Rivers")).not.toContain("<image")
})

let root: ReturnType<typeof createRoot>
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

async function show(save?: TideSave, record?: CourtRecord) {
  const children = React.createElement(InventoryPanel, {
    items: [],
    onUseItem: vi.fn(),
    onDropItem: vi.fn(),
  })
  const props = { save, record, events: [], playerId: "fixture", hero: "Pip", children }
  await React.act(async () => root.render(React.createElement(CourtProgress, props)))
}

function trip(start: "ferry" | "writ", ...actions: OutingAction[]) {
  const first = readTide({ version: 1, moves: [start, "align", "dance"], die: 12 })!
  const save = actions.reduce(
    (current, action) => moveTide(current, outingCode(action, current.outing), () => 19)!,
    first,
  )
  return readTide(JSON.parse(JSON.stringify(save)))!
}

it("keeps old bags empty and never awards a charm for entering the tavern or a partial win", async () => {
  for (const save of [
    undefined,
    trip("ferry"),
    trip("ferry", "tavern"),
    trip("ferry", "tavern", "duel", "spark"),
  ]) {
    await show(save)
    expect(document.body.textContent).toContain("No items yet")
    expect(document.querySelector("details")).toBeNull()
  }
})

it("restores the two earned memories without duplicating or granting consumable stacks", async () => {
  const save = trip("ferry", "tavern", "duel", "spark", "spark", "garden", "dance", "story")
  await show(save)
  await show(save)
  const summaries = [...document.querySelectorAll("summary")]
  expect(summaries.map((s) => s.querySelector("strong")?.textContent)).toEqual([
    "Starling charm",
    "Pear blossom",
  ])
  for (const summary of summaries) {
    expect(summary.querySelector('svg[aria-hidden="true"]')).toBeTruthy()
    expect(summary.closest("details")?.open).toBe(false)
    summary.click()
    expect(summary.closest("details")?.open).toBe(true)
  }
  expect(document.body.textContent).toContain("Miri’s lantern duel")
  expect(document.body.textContent).toContain("second dance")
  expect(document.querySelector("button")).toBeNull()
})

it.each([
  ["ferry", "vow", "blue teacup"],
  ["ferry", "voyage", "cove map"],
  ["writ", "vow", "music book"],
  ["writ", "voyage", "dawn lens"],
] as const)("remembers the %s %s blossom with no transcript", async (start, choice, memory) => {
  await show(trip(start, "garden", "dance", choice, "story"))
  expect(document.querySelector("details p")?.textContent).toContain(memory)
  expect(document.body.textContent).not.toContain("Starling charm")
})

it("retains the crossing instructions only while a key is held", async () => {
  const save = readTide({ version: 1, moves: ["ferry", "align", "pact", "hide", "court"], die: 9 })!
  const { version, voyage } = beginCourt(save)
  await show(save, { version, voyage, stage: "held", route: "stairs" })
  expect(document.querySelector("h4 svg")).toBeTruthy()
  expect(document.body.textContent).toContain("Dawn key · In hand")
  expect(document.body.textContent).toContain("Open the sealed gallery")
  await show(save, { version, voyage, stage: "spent", route: "stairs" })
  expect(document.body.textContent).toContain("Dawn key · Spent")
  expect(document.body.textContent).not.toContain("Open the sealed gallery")
})

it("inspects a dose, prevents repeat use in flight and reflects only confirmed quantities", async () => {
  const potion: InventoryItem = {
    id: "dose",
    player_id: "local",
    item_name: "Potion of Greater Healing",
    item_type: "supply",
    description: "A tiny red vial.",
    quantity: 2,
    damage: null,
    armor_bonus: 0,
    is_equipped: false,
    value_gp: 2,
    weight_lb: 1,
    slot: null,
    rarity: "rare",
    damage_type: null,
    properties: null,
    created_at: "",
  }
  let finish!: () => void
  const onUseItem = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve
      }),
  )
  const render = (quantity: number) =>
    React.act(async () =>
      root.render(
        React.createElement(InventoryPanel, {
          items: [
            { ...potion, quantity },
            { ...potion, id: "climb", item_name: "Potion of Climbing" },
          ],
          onUseItem,
        }),
      ),
    )
  await render(2)
  const inspect = document.querySelector<HTMLButtonElement>(
    'button[aria-label^="Expand item details"]',
  )!
  await React.act(async () => inspect.click())
  expect(inspect.getAttribute("aria-expanded")).toBe("true")
  expect(document.getElementById(inspect.getAttribute("aria-controls")!)?.textContent).toContain(
    "tiny red vial",
  )
  expect(document.body.textContent).toContain("4d4+4")
  expect(document.body.textContent).toContain("climbing speed")
  const uses = [...document.querySelectorAll("button")].filter(
    (button) => button.textContent === "Use",
  )
  expect(uses).toHaveLength(1)
  const [use] = uses
  await React.act(async () => use.click())
  expect(use.disabled).toBe(true)
  use.click()
  expect(onUseItem.mock.calls).toEqual([["dose"]])
  await React.act(async () => finish())
  expect(document.body.textContent).toContain("2 uses left")
  await render(1)
  expect(document.querySelector('strong[aria-live="polite"]')?.textContent).toBe("1 use left")
})

it("gives named relics distinct art independent of surrounding labels", () => {
  const names = [
    "Starling charm",
    "Pear blossom",
    "Dawn key",
    "Moon key",
    "Pearl fare",
    "Wakeglass",
    "Seal of the Ninth Bell",
    "Silver clapper",
  ]
  const icons = names.map((name) => renderToStaticMarkup(React.createElement(WorldItem, { name })))
  expect(new Set(icons).size).toBe(names.length)
})
