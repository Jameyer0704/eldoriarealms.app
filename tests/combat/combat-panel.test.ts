// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CombatPanel } from "@/components/combat/combat-panel"
import type { CombatEncounter, CombatGearItem, CombatSpellOption } from "@/lib/game/combat/types"

const { act, createElement } = React

const encounter: CombatEncounter = {
  id: "enc-ui",
  registered: true,
  ownerPlayerId: "p1",
  revision: 1,
  seed: "ui",
  status: "active",
  round: 1,
  turnIndex: 0,
  order: ["p1", "e1"],
  fighters: [
    {
      id: "p1",
      name: "Mira",
      team: "player",
      hp: 10,
      maxHp: 10,
      ac: 12,
      initiative: 16,
      dexMod: 2,
      attackBonus: 4,
      damageExpr: "1d8+2",
    },
    {
      id: "e1",
      name: "Dock thug",
      team: "enemy",
      enemyId: "dock-thug",
      hp: 10,
      maxHp: 10,
      ac: 12,
      initiative: 9,
      dexMod: 1,
      attackBonus: 3,
      damageExpr: "1d6+1",
      intent: { kind: "attack", label: "Winding up a slash" },
    },
  ],
  playerDefending: false,
  lastRoll: {
    die: "d20",
    natural: 14,
    modifiers: [
      { label: "DEX", value: 2 },
      { label: "Proficiency", value: 2 },
    ],
    total: 18,
    targetAc: 12,
    hit: true,
    critical: false,
    fumble: false,
  },
  lastFeedback: { kind: "damage", amount: 6, targetName: "Dock thug", text: "Dock thug takes 6 damage." },
  loot: [],
  gold: 0,
  xp: 0,
}

const inventory: CombatGearItem[] = [
  { id: "potion", name: "Potion of Healing", itemType: "potion", equipped: false, quantity: 1, healExpr: "2d4+2" },
]

const spells: CombatSpellOption[] = [
  { id: "fire_bolt", name: "Fire Bolt", level: 0, damage: "1d10", attack: true },
  { id: "magic_missile", name: "Magic Missile", level: 1, damage: "3d4+3", attack: false },
]

let root: ReturnType<typeof createRoot>
let host: HTMLDivElement

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe("CombatPanel", () => {
  it("renders Attack, Spell, Defend, Item, and Flee cards", async () => {
    await act(async () =>
      root.render(
        createElement(CombatPanel, {
          encounter,
          player: {
            name: "Mira",
            hp: 10,
            maxHp: 10,
            ac: 12,
            spellSlots: { "1": 2 },
            spellSlotsMax: { "1": 2 },
          },
          inventory,
          spells,
          onAction: () => undefined,
        }),
      ),
    )
    const labels = [...host.querySelectorAll("[data-combat-action='combat-action-card']")].map((node) => node.textContent)
    expect(labels.join(" ")).toMatch(/Attack/)
    expect(labels.join(" ")).toMatch(/Spell/)
    expect(labels.join(" ")).toMatch(/Defend/)
    expect(labels.join(" ")).toMatch(/Item/)
    expect(labels.join(" ")).toMatch(/Flee/)
  })

  it("shows the d20 pill, modifier breakdown, intent, and turn order", async () => {
    await act(async () =>
      root.render(
        createElement(CombatPanel, {
          encounter,
          player: {
            name: "Mira",
            hp: 10,
            maxHp: 10,
            ac: 12,
            spellSlots: { "1": 2 },
            spellSlotsMax: { "1": 2 },
          },
          inventory,
          spells,
          onAction: () => undefined,
        }),
      ),
    )
    expect(host.querySelector("[data-testid='combat-d20-pill']")?.textContent).toMatch(/14/)
    expect(host.textContent).toMatch(/DEX/)
    expect(host.textContent).toMatch(/Winding up a slash/)
    expect(host.querySelector("[data-testid='combat-turn-order']")).toBeTruthy()
    expect(host.textContent).toMatch(/6 damage/)
  })

  it("disables leveled spells when no slots remain", async () => {
    await act(async () =>
      root.render(
        createElement(CombatPanel, {
          encounter,
          player: {
            name: "Mira",
            hp: 10,
            maxHp: 10,
            ac: 12,
            spellSlots: { "1": 0 },
            spellSlotsMax: { "1": 2 },
          },
          inventory,
          spells,
          onAction: () => undefined,
        }),
      ),
    )
    const spellCard = [...host.querySelectorAll("[data-combat-action='combat-action-card']")].find((node) =>
      node.textContent?.includes("Spell"),
    ) as HTMLButtonElement
    await act(async () => spellCard.click())
    const missile = [...host.querySelectorAll("button")].find((node) => node.textContent?.includes("Magic Missile"))
    expect(missile).toBeTruthy()
    expect(missile?.disabled).toBe(true)
  })

  it("shows victory loot", async () => {
    await act(async () =>
      root.render(
        createElement(CombatPanel, {
          encounter: {
            ...encounter,
            status: "victory",
            loot: [{ id: "potion_of_healing", name: "Potion of Healing", itemType: "potion", quantity: 1 }],
            gold: 8,
            xp: 100,
          },
          player: {
            name: "Mira",
            hp: 10,
            maxHp: 10,
            ac: 12,
            spellSlots: { "1": 2 },
            spellSlotsMax: { "1": 2 },
          },
          inventory,
          spells,
          onAction: () => undefined,
        }),
      ),
    )
    expect(host.textContent).toMatch(/Victory/)
    expect(host.textContent).toMatch(/Potion of Healing/)
  })
})
