// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { ExploreCombatOverlay } from "@/components/explore/combat/explore-combat-overlay"
import { startExploreCombat, defaultPlayerCellForScene } from "@/lib/game/explore/combat-start"
import { resolveExploreCombatAction } from "@/lib/game/explore/combat-resolve"
import { BOSS_HARBOR_BAILIFF_VANE } from "@/lib/game/bosses"
import {
  parseExploreCombatState,
  serializeExploreCombatState,
} from "@/lib/game/explore/combat-memory"
import { ExploreShopSheet } from "@/components/explore/shop/explore-shop-sheet"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import type { PlayerAction } from "@/lib/game/explore/schema"
import { TravelGuide } from "@/components/game/world-scene"
import { WorldMap } from "@/components/world-map"
import { WorldCanvas } from "@/components/game/world-canvas"
import { RegionMapView } from "@/components/explore/map/region-map-view"
import { readExploreTravelWorldState } from "@/lib/game/explore/travel-resolve"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { ExploreStage } from "@/components/explore/explore-stage"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import type { CommandHandler } from "@/lib/game/action-commands"

vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreState: vi.fn(async () => ({})),
  patchExploreCombat: vi.fn(async () => {}),
}))

const docks = serializeExploreScenesPack().loc_harbor_docks!
const target = {
  ...docks.hotspots[0]!,
  label: "Harbor bell",
  type: "object" as const,
  visibleWhen: undefined,
  lockedWhen: undefined,
  standAt: docks.spawns.default,
  actions: ["inspect" as const, "open" as const, "cast" as const],
}
const hidden = { ...target, id: "secret", label: "Hidden stash", visibleWhen: { flag: "missing" } }
const scene = { ...docks, hotspots: [target, hidden], npcSpawns: [] }
const command = React.createRef<CommandHandler>()
const submit = vi.fn(() => true)
let root: ReturnType<typeof createRoot>
const { act } = React

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion"),
    addEventListener() {},
    removeEventListener() {},
  }))
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function render(interactionDisabled = false) {
  return act(async () =>
    root.render(
      React.createElement(ExploreStage, {
        scene,
        commandRef: command,
        onDmVerbSelect: submit,
        interactionDisabled,
      }),
    ),
  )
}

function get(selector: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) throw new Error("Missing " + selector)
  return el
}

function key(el: Element, key: string) {
  return act(async () => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
  })
}

it("supports keyboard traversal, restores the opener and runs the same target by typing", async () => {
  await render()
  const trigger = get('[aria-haspopup="menu"][aria-label*="Harbor bell"]')
  trigger.focus()
  await act(async () => trigger.click())
  expect(trigger.getAttribute("aria-expanded")).toBe("true")
  expect(document.activeElement?.textContent).toBe("Inspect")
  await key(document.activeElement!, "ArrowLeft")
  expect(document.activeElement?.textContent).toBe("Cast")
  await key(document.activeElement!, "Home")
  await key(document.activeElement!, "ArrowDown")
  expect(document.activeElement?.textContent).toBe("Open")
  await key(document.activeElement!, "Escape")
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute("aria-expanded")).toBe("false")
  await act(async () => trigger.click())
  await act(async () => get('[role="menuitem"]').click())
  expect(submit).toHaveBeenCalledWith("inspect", target.id, "radial")
  expect(document.activeElement).toBe(trigger)
  await act(async () => {
    expect(command.current!.run("inspect the harbor bell")).toBe(true)
  })
  expect(submit).toHaveBeenLastCalledWith("inspect", target.id, "typed")
  expect(submit).toHaveBeenCalledTimes(2)
})

it("offers the same filtered actions in read view and respects the board lock", async () => {
  await render()
  await act(async () => {
    command.current!.run("read")
  })
  const list = get('[aria-label="Scene actions"]')
  expect(list.textContent).toContain("Harbor bell")
  expect(list.textContent).toContain("Inspect")
  expect(list.textContent).not.toContain("Hidden stash")
  expect(command.current!.run("open hidden stash")).toBe(false)
  expect(typeof command.current!.run("inspect #99")).toBe("string")
  expect(typeof command.current!.run("actions 0")).toBe("string")
  await act(async () => list.querySelector("button")!.click())
  expect(get('[role="menu"]').textContent).toContain("Cast")
  await render(true)
  expect(document.querySelector('[role="menu"]')).toBeNull()
  expect((get('[aria-haspopup="menu"]') as HTMLButtonElement).disabled).toBe(true)
  expect(typeof command.current!.run("cast harbor bell")).toBe("string")
  expect(submit).not.toHaveBeenCalled()
})

it("only moves with keys on the focused walking surface and keeps a hidden pad out of tab order", async () => {
  await render()
  const editor = document.body.appendChild(document.createElement("textarea"))
  editor.focus()
  const event = new KeyboardEvent("keydown", { key: "w", bubbles: true, cancelable: true })
  await act(async () => {
    editor.dispatchEvent(event)
  })
  expect(event.defaultPrevented).toBe(false)
  expect(document.querySelector('[aria-label="Walk up"]')).toBeNull()
  await act(async () => {
    expect(command.current!.run("Move")).toBe(true)
  })
  expect(get('[aria-label="Walk up"]')).toBeTruthy()
  await act(async () => {
    expect(command.current!.run("Move with direction buttons")).toBe(true)
  })
  expect(document.querySelector('[aria-label="Walk up"]')).toBeNull()
  const plane = get('[aria-label="Walk in scene"]')
  plane.focus()
  await act(async () => plane.click())
  expect(get('[aria-label="Walk up"]')).toBeTruthy()
  const avatar = get('[data-testid="explore-avatar"]')
  const column = () => Math.floor((parseFloat(avatar.style.left) * 32) / 100)
  const before = column()
  await key(plane, "ArrowRight")
  expect(column()).toBe(before + 1)
  await act(async () => {
    command.current!.run("walk left")
  })
  expect(column()).toBe(before)
})

function encounter(boss = false) {
  const { combat } = startExploreCombat(
    {
      sessionId: "test",
      locationId: docks.locationId,
      source: "hotspot",
      seed: "turn",
      playerCell: defaultPlayerCellForScene(docks),
      clientTurn: 1,
      enemyIds: ["dock-thug"],
      bossId: boss ? BOSS_HARBOR_BAILIFF_VANE.id : undefined,
    },
    docks,
  )
  combat.turnIndex = combat.order.indexOf("player")
  return combat
}

it("returns focus to the initiating marker when combat finishes", async () => {
  const request = vi.fn()
  const stage = (combat: ReturnType<typeof encounter> | null) =>
    act(async () =>
      root.render(
        React.createElement(ExploreStage, {
          scene: docks,
          combat,
          onRequestCombat: request,
          onCombatPlayerAction: vi.fn(),
        }),
      ),
    )
  await stage(null)
  const marker = () => get('button[aria-label*="Dock thug"]')
  marker().focus()
  await act(async () => marker().click())
  const attack = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')).find(
    (b) => b.textContent === "Attack",
  )!
  await act(async () => attack.click())
  expect(request).toHaveBeenCalledTimes(1)
  await stage(encounter())
  expect(document.activeElement).toBe(get('[aria-label="Combat"]'))
  await stage(null)
  expect(document.activeElement === marker()).toBe(true)
})

it("dispatches each dock button and typed label to the same combat action, including real movement", async () => {
  const actions: PlayerAction[] = []
  const combat = encounter()
  await act(async () =>
    root.render(
      React.createElement(ExploreCombatOverlay, {
        sessionId: "test",
        clientTurn: 1,
        combat,
        walkable: docks.walkable,
        commandRef: command,
        onPlayerAction: (action) => actions.push(action),
      }),
    ),
  )
  const buttons = get('[aria-label="Combat actions"]').querySelectorAll("button")
  expect(Array.from(buttons).map((b) => b.textContent)).toEqual(
    expect.arrayContaining(["Attack", "Move", "Dash", "Cast", "Item", "Talk", "End turn"]),
  )
  for (const button of buttons) {
    await act(async () => button.click())
    const clicked = actions.at(-1)!
    expect(clicked.source).toBe("combat")
    await act(async () => {
      expect(command.current!.run(button.textContent!)).toBe(true)
    })
    const typed = actions.at(-1)!
    expect(typed).toEqual({ ...clicked, id: expect.any(String), source: "typed" })
    if (typed.verb === "move") {
      const player = combat.fighters.find((f) => f.id === "player")!
      const result = resolveExploreCombatAction(
        { action: typed, combat, contentMode: "standard" },
        docks.walkable,
      )
      expect(result.refused).toBeUndefined()
      expect(result.combat?.fighters.find((f) => f.id === "player")?.cell).not.toEqual(player.cell)
    }
  }
  expect(actions).toHaveLength(buttons.length * 2)
  expect(typeof command.current!.run("attack somebody else")).toBe("string")
  expect(typeof command.current!.run("dash 50,50")).toBe("string")
  expect(actions).toHaveLength(buttons.length * 2)
})

it("distinguishes combatants with identical names by their displayed cell or number", async () => {
  const combat = encounter()
  const first = combat.fighters.find((f) => f.team === "enemy")!
  const other = { ...first, id: "other", cell: { ...first.cell, col: first.cell.col + 1 } }
  combat.fighters.push(other)
  const onAction = vi.fn()
  await act(async () =>
    root.render(
      React.createElement(ExploreCombatOverlay, {
        sessionId: "test",
        clientTurn: 1,
        combat,
        walkable: docks.walkable,
        commandRef: command,
        onPlayerAction: onAction,
      }),
    ),
  )
  const options = get('[aria-label="Combat"] select').querySelectorAll("option")
  expect(typeof command.current!.run("attack " + first.name)).toBe("string")
  expect(onAction).not.toHaveBeenCalled()
  await act(async () => {
    expect(command.current!.run("target " + options[1]!.textContent)).toBe(true)
  })
  expect(options[1]!.selected).toBe(true)
  await act(async () => {
    expect(command.current!.run("talk to #1")).toBe(true)
  })
  expect(onAction).toHaveBeenCalledWith(
    expect.objectContaining({ target: { kind: "enemy", id: first.id } }),
  )
})

it("supports every boss stance by label and prevents both controls acting for the enemy", async () => {
  const combat = parseExploreCombatState(serializeExploreCombatState(encounter(true)))!
  expect(combat.bossDef?.id).toBe(BOSS_HARBOR_BAILIFF_VANE.id)
  const onAction = vi.fn()
  const renderCombat = () =>
    act(async () =>
      root.render(
        React.createElement(ExploreCombatOverlay, {
          sessionId: "test",
          clientTurn: 1,
          combat: { ...combat },
          walkable: docks.walkable,
          commandRef: command,
          onPlayerAction: onAction,
        }),
      ),
    )
  await renderCombat()
  const buttons = get('[aria-label="Boss stance choices"]').querySelectorAll("button")
  expect(buttons).toHaveLength(3)
  for (const button of buttons) {
    await act(async () => button.click())
    const click = onAction.mock.calls.at(-1)![0]
    await act(async () => {
      expect(command.current!.run(button.textContent!)).toBe(true)
    })
    expect(onAction).toHaveBeenLastCalledWith({ ...click, id: expect.any(String), source: "typed" })
  }
  combat.turnIndex = combat.order.findIndex((id) => id !== "player")
  await renderCombat()
  expect(buttons[0]!.disabled).toBe(true)
  expect(typeof command.current!.run("strike")).toBe("string")
  expect(typeof command.current!.run("end turn")).toBe("string")
  expect(onAction).toHaveBeenCalledTimes(6)
  const invalid = { ...onAction.mock.calls.at(-1)![0], verb: "cast" }
  expect(
    resolveExploreCombatAction({ action: invalid, combat, contentMode: "standard" }, docks.walkable)
      .refused?.reason,
  ).toMatch(/turn/)
})

it("preserves combat and travel state when a walk finishes", () => {
  const saved = { combat: encounter(), travelTicks: 4 }
  const updated = mergeExploreIntoStoryMemory(
    { explore: saved },
    { pos: { docks: docks.spawns.default } },
  )
  expect(updated.explore).toMatchObject(saved)
})

async function enterCommand(label: string, text: string) {
  const form = get('form[aria-label="' + label + '"]')
  form.querySelector("input")!.value = text
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
}

it("selects, enters, walks and fast travels from local map commands or buttons and honors draft locks", async () => {
  const walk = vi.fn()
  const fast = vi.fn()
  const enter = vi.fn()
  const close = vi.fn()
  const memory = {
    placeVisits: { loc_moon_garden: { visits: 1 } },
    world: { discoveredLocationIds: ["loc_moon_garden"] },
  }
  const map = (blocked = false) =>
    act(async () =>
      root.render(
        React.createElement(RegionMapView, {
          state: readExploreTravelWorldState(memory, "loc_harbor_docks"),
          memory,
          onTravelHere: walk,
          onFastTravel: fast,
          onEnter: enter,
          onClose: close,
          travelBlocked: blocked,
        }),
      ),
    )
  await map()
  const moon = get('button[aria-label^="Moon Garden"]')
  await act(async () => moon.click())
  expect(moon.getAttribute("aria-pressed")).toBe("true")
  expect(get('[role="status"]').textContent).toContain("Moon Garden")
  await key(moon, "Home")
  expect(document.activeElement).toBe(get('[aria-label="Region map"] button'))
  const button = (text: string) =>
    Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.startsWith(text))!
  await act(async () => button("Travel").click())
  await act(async () => button("Go straight there").click())
  await enterCommand("Map command", "travel")
  await enterCommand("Map command", "fast travel to Moon Garden")
  for (const callback of [walk, fast]) {
    expect(callback.mock.calls.map((call) => call[0])).toEqual([
      "loc_moon_garden",
      "loc_moon_garden",
    ])
  }
  await enterCommand("Map command", "select Harbor Docks")
  await enterCommand("Map command", "enter")
  await act(async () => button("Enter").click())
  expect(enter).toHaveBeenCalledTimes(2)
  await map(true)
  await enterCommand("Map command", "Moon Garden")
  expect(moon.getAttribute("aria-pressed")).toBe("true")
  expect(button("Travel").disabled).toBe(true)
  await enterCommand("Map command", "travel to Moon Garden")
  expect(get('[role="alert"]').textContent).toMatch(/travel/i)
  expect(walk).toHaveBeenCalledTimes(2)
  await enterCommand("Map command", "close map")
  expect(close).toHaveBeenCalledTimes(1)
  expect(enter).toHaveBeenCalledTimes(2)
})

it("routes authored scene actions through the board and keeps local battles out of narration", async () => {
  const turn = vi.fn(async () => {})
  await act(async () =>
    root.render(
      React.createElement(ExploreBoardMount, {
        sessionId: "test",
        scene: docks,
        storyMemory: { clock: { time: "dusk", day: 1 } },
        commandRef: command,
        onSubmitExploreTurn: turn,
        allowMature: false,
      }),
    ),
  )
  await act(async () => {
    expect(command.current!.run("talk to Ysra")).toBe(true)
  })
  expect(turn).toHaveBeenCalledWith(
    expect.objectContaining({
      action: expect.objectContaining({
        verb: "talk",
        source: "typed",
        target: { kind: "npc", id: "hs-npc-ysra-venn" },
      }),
    }),
    "I talk to Ysra Venn.",
  )
  await act(async () => {
    expect(command.current!.run("go through Lantern and Lark")).toBe(true)
  })
  expect(turn).toHaveBeenLastCalledWith(
    expect.objectContaining({
      action: expect.objectContaining({ verb: "go_through", source: "typed" }),
    }),
    "I set out for Lantern & Lark.",
  )
  await act(async () => {
    expect(command.current!.run("attack dock thug")).toBe(true)
  })
  expect(get('[aria-label="Combat"]').textContent).toContain("Dock thug")
  expect(turn).toHaveBeenCalledTimes(2)
})

it("lets a traveler prepare the same route and view the pack without sending a turn", async () => {
  const travel = vi.fn()
  const close = vi.fn()
  const guide = (blocked = false) =>
    act(async () =>
      root.render(
        React.createElement(TravelGuide, {
          hero: "Wren",
          location: "Lantern Quay",
          travel,
          blocked,
          onClose: close,
        }),
      ),
    )
  await guide()
  const tower = Array.from(document.querySelectorAll("nav button")).find(
    (el) => el.textContent === "Tower",
  )!
  await act(async () => (tower as HTMLButtonElement).click())
  await enterCommand("Prepare a route", "Travel to Tower")
  expect(travel.mock.calls).toEqual([["Tide Observatory"], ["Tide Observatory"]])
  await enterCommand("Prepare a route", "Beyond the harbor")
  expect(get("details").hasAttribute("open")).toBe(true)
  await enterCommand("Prepare a route", "Travel pack")
  expect(get("details:nth-of-type(2)").hasAttribute("open")).toBe(true)
  await guide(true)
  await enterCommand("Prepare a route", "Moon Garden")
  expect(get('[role="alert"]').textContent).toMatch(/draft/)
  expect(travel).toHaveBeenCalledTimes(2)
  await enterCommand("Prepare a route", "Back to story")
  expect(close).toHaveBeenCalledOnce()
})

it("matches landmark selection, list view, current location and discovered travel", async () => {
  const travel = vi.fn()
  const prefill = vi.fn()
  const map = (travelDisabled = false) =>
    act(async () =>
      root.render(
        React.createElement(WorldMap, {
          onLocationSelect: travel,
          onPrefillTravel: prefill,
          currentLocation: "Frosthold",
          travelDisabled,
          discovered: [
            { name: "Lantern Quay", current: false, mentions: 0, visits: 1, context: null },
          ],
        }),
      ),
    )
  await map()
  await enterCommand("Landmark command", "select Frosthold")
  expect(get('[aria-label*="Frosthold"]').getAttribute("aria-pressed")).toBe("true")
  await enterCommand("Landmark command", "Travel to Frosthold")
  expect(travel).not.toHaveBeenCalled()
  await enterCommand("Landmark command", "list")
  await enterCommand("Landmark command", "The Lantern Bridge")
  expect(get("button[aria-pressed=true]:not([data-slot])").textContent).toContain(
    "The Lantern Bridge",
  )
  await enterCommand("Landmark command", "Travel")
  expect(travel).toHaveBeenCalledWith("The Lantern Bridge")
  await enterCommand("Landmark command", "Travel to Harbor Docks")
  expect(prefill).toHaveBeenCalledWith("Harbor Docks")
  await map(true)
  await enterCommand("Landmark command", "Travel to Harbor Docks")
  expect(prefill).toHaveBeenCalledOnce()
})

it("uses the current canvas for local pins, contacts, regions and protected drafts", async () => {
  const travel = vi.fn()
  const speak = vi.fn()
  const map = (blocked = false) =>
    act(async () =>
      root.render(
        React.createElement(WorldCanvas, {
          commandRef: command,
          area: "harbor",
          id: "tavern",
          location: "The Lantern & Lark",
          hero: "Wren",
          together: false,
          busy: false,
          hasDraft: false,
          travel,
          speak,
          blocked,
        }),
      ),
    )
  const run = (text: string) =>
    act(async () => {
      expect(command.current!.run(text)).toBe(true)
    })
  await map()
  await act(async () => get('[aria-label="Write to Miri"]').click())
  await run("Write to Miri")
  expect(speak.mock.calls.map((call) => call[0])).toEqual(["Miri", "Miri"])
  await run("Back to Harbor Docks")
  await run("Local map")
  const quay = get('[data-stop="quay"]')
  await act(async () => quay.click())
  await run("travel to Harbor Docks")
  expect(travel.mock.calls.map((call) => call[0])).toEqual([
    "Harbor Docks",
    "Harbor Docks",
    "Harbor Docks",
  ])
  await run("all regions")
  expect(get('[aria-label="Regions of Eldoria"]')).toBeTruthy()
  await run("local map")
  await map(true)
  expect(typeof command.current!.run("Travel to Harbor Docks")).toBe("string")
  expect(travel).toHaveBeenCalledTimes(3)
  await run("return to the Lantern and Lark")
  expect(get('[aria-label^="Inside"]').getAttribute("aria-label")).toBe("Inside the Lantern & Lark")
})

it("selects a radial action by typing its label in the menu, without moving the avatar", async () => {
  await render()
  const trigger = get('[aria-haspopup="menu"]')
  await act(async () => trigger.click())
  for (const letter of "cast") await key(document.activeElement!, letter)
  expect(document.activeElement?.textContent).toBe("Cast")
  await act(async () => (document.activeElement as HTMLButtonElement).click())
  expect(submit).toHaveBeenCalledWith("cast", target.id, "radial")
  expect(document.activeElement).toBe(trigger)
})

it("keeps keyboard navigation inside the fictional merchant sheet and lets a command close it", async () => {
  const close = vi.fn()
  const trade = vi.fn()
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })
  const original = HTMLDialogElement.prototype.showModal
  HTMLDialogElement.prototype.showModal = showModal
  try {
    await act(async () =>
      root.render(
        React.createElement(ExploreShopSheet, {
          shopId: "empty",
          goldGp: 0,
          stacks: [],
          onClose: close,
          onBuy: trade,
          onSell: trade,
        }),
      ),
    )
    expect(showModal).toHaveBeenCalledOnce()
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Close shop")
    await enterCommand("Merchant command", "Sell")
    expect(get("button[aria-pressed=true]").textContent).toBe("Sell")
    await enterCommand("Merchant command", "Close shop")
    expect(close).toHaveBeenCalledOnce()
    expect(trade).not.toHaveBeenCalled()
  } finally {
    HTMLDialogElement.prototype.showModal = original
  }
})
