// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { TravelGuide } from "@/components/game/world-scene"
import { travelPrefill } from "@/lib/game/world-map-log"
import { travelGuidance } from "@/lib/game/world-view"
import type { InventoryItem } from "@/lib/types"

afterEach(() => vi.unstubAllGlobals())

it("carries the same hero and pack between region and harbor and protects a pending draft", async () => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const element = document.createElement("div")
  const root = createRoot(element)
  const draft = vi.fn(travelPrefill)
  const inventory = [
    { id: "a", item_name: "Moon ring", quantity: 1, is_equipped: true },
    { id: "b", item_name: "Pear", quantity: 2 },
    { id: "c", item_name: "Spent charm", quantity: 0 },
  ] as InventoryItem[]
  const render = (location: string, blocked = false) => React.act(async () => {
    root.render(React.createElement(TravelGuide, {
      key: location, location, hero: "Wren", travel: draft, inventory, blocked,
    }))
  })
  const openPack = () => React.act(async () => {
    const pack = element.querySelectorAll("details")[1]
    pack.open = true
    pack.dispatchEvent(new Event("toggle"))
  })
  try {
    await render("Emberforge — Ironspire")
    expect(element.querySelectorAll("details button")).toHaveLength(7)
    expect(element.querySelector("[aria-current]")?.textContent).toContain("Daren Coalhand")
    expect(element.textContent).toContain("Marrow Wick")
    await openPack()
    expect(element.querySelectorAll("li svg")).toHaveLength(2)
    const docks = Array.from(element.querySelectorAll("nav button")).find(b => b.textContent === "Harbor Docks")
    await React.act(async () => { (docks as HTMLButtonElement).click() })
    expect(draft).toHaveBeenCalledTimes(1)
    expect(element.textContent).toContain("Ready to go to Harbor Docks.")
    expect(travelGuidance(draft.mock.results[0].value)).toContain("[LOCATION: Lantern Quay]")
    await render("Lantern Quay", true)
    await openPack()
    expect(element.textContent).toContain("Wren · Harbor Docks")
    expect(element.textContent).toContain("Moon ringEquipped")
    expect(element.textContent).toContain("Pear × 2")
    expect(element.textContent).not.toContain("Spent charm")
    expect(element.querySelectorAll("nav button:enabled")).toHaveLength(0)
    expect(draft).toHaveBeenCalledTimes(1)
  } finally {
    await React.act(async () => root.unmount())
  }
})
