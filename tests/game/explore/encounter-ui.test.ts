// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { ExploreEncounter } from "@/components/explore/combat/explore-encounter"
import { takeExploreCombatTurn } from "@/app/actions/explore-state-actions"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { serializeExploreCombatState } from "@/lib/game/explore/combat-memory"
import { startExploreCombat, defaultPlayerCellForScene } from "@/lib/game/explore/combat-start"
import { COMBAT_FLEE_CHOICE, type CombatActionResult } from "@/lib/game/explore/combat-types"

vi.mock("@/app/actions/explore-state-actions", () => ({ takeExploreCombatTurn: vi.fn() }))
const turn = vi.mocked(takeExploreCombatTurn)
const scenes = serializeExploreScenesPack()
const scene = scenes["loc_harbor_docks"] ?? scenes["loc-harbor-docks"]
const refresh = vi.fn()
let root: Root
let mount: HTMLElement

function encounter() {
  const arena = getExploreSceneByLocationId(scene.locationId)!
  const { combat } = startExploreCombat(
    {
      sessionId: "s",
      locationId: scene.locationId,
      seed: "dialog",
      source: "spawn",
      clientTurn: 0,
      playerCell: defaultPlayerCellForScene(arena),
      enemyIds: [],
      ownerPlayerId: "p",
      hero: {
        character_class: "Wizard",
        character_name: "Jules",
        wisdom: 10,
        charisma: 10,
        intelligence: 16,
        dexterity: 14,
        strength: 8,
        armor_class: 12,
        level: 5,
        hit_points: 21,
        max_hit_points: 30,
      },
    },
    arena,
  )
  combat.turnIndex = combat.order.indexOf("player")
  combat.revision = 7
  return combat
}

function render(memory: Record<string, unknown> = {}) {
  return React.act(async () =>
    root.render(
      React.createElement(ExploreEncounter, {
        sessionId: "s",
        playerId: "p",
        scene,
        memory,
        level: 5,
        difficulty: "standard",
        disabled: false,
        requested: false,
        onDismiss: () => {},
        onRefresh: refresh,
      }),
    ),
  )
}

function button(label: string) {
  return Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent?.trim() === label,
  )
}

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.resetAllMocks()
  mount = document.body.appendChild(document.createElement("main"))
  root = createRoot(mount)
})

afterEach(async () => {
  await React.act(async () => root.unmount())
  mount.remove()
  vi.unstubAllGlobals()
})

it("previews a voluntary fight and only sends a command on confirmation", async () => {
  const combat = encounter()
  turn.mockResolvedValueOnce({
    combat,
    actionId: "start",
    applied: [],
    narrationHint: "Steel is drawn.",
  })
  await render()
  await React.act(async () => button("Fight Dock thug")!.click())
  expect(document.body.textContent).toContain("100 XP")
  expect(turn).not.toHaveBeenCalled()
  await React.act(async () => button("Roll initiative")!.click())
  expect(turn).toHaveBeenCalledWith("s", { kind: "start" })
  expect(document.body.textContent).toContain("21/30 HP")
  expect(button("Attack")?.disabled).toBe(true)
  expect(button("Approach")?.disabled).toBe(false)
  expect(button("Cantrip")?.disabled).toBe(false)
  expect(button("Item")).toBeUndefined()
  expect(button("Talk")).toBeUndefined()
})

it("resumes a saved turn, ignores double clicks and keeps the outcome until dismissed", async () => {
  const combat = encounter()
  await render({ explore: { combat: serializeExploreCombatState(combat) } })
  let complete!: (value: CombatActionResult) => void
  turn.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        complete = resolve
      }),
  )
  await React.act(async () => {
    button("Cantrip")!.click()
    button("Cantrip")!.click()
  })
  expect(turn).toHaveBeenCalledTimes(1)
  expect(turn.mock.calls[0][1]).toMatchObject({
    kind: "act",
    revision: 7,
    encounterId: combat.encounterId,
    action: { verb: "cast", target: { kind: "enemy", id: combat.fighters[1].id } },
  })
  expect(button("End turn")?.disabled).toBe(true)
  await React.act(async () =>
    complete({
      actionId: "done",
      combat: { ...combat, status: "victory" },
      applied: [],
      narrationHint: "A hit.",
      ui: { banner: "Victory · 100 XP · 8 gp · Ferry-rope bracelet" },
    }),
  )
  expect(document.body.textContent).toContain("Victory · 100 XP · 8 gp · Ferry-rope bracelet")
  expect(button("Cantrip")).toBeUndefined()
  await React.act(async () => button("Return to story")!.click())
  expect(refresh).toHaveBeenCalled()
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(button("Fight Dock thug")).toBeUndefined()
})

it("lets the hero retreat without an action and hides cleared challenges", async () => {
  const combat = { ...encounter(), actionRemaining: 0 }
  turn.mockResolvedValueOnce({
    combat: { ...combat, status: "fled" },
    actionId: "exit",
    applied: [],
    narrationHint: "You withdraw.",
  })
  await render({ explore: { combat: serializeExploreCombatState(combat) } })
  expect(button("Cantrip")?.disabled).toBe(true)
  await React.act(async () => button("Withdraw")!.click())
  expect(turn.mock.calls[0][1]).toMatchObject({
    action: { verb: "wait", choiceId: COMBAT_FLEE_CHOICE },
  })
  await React.act(async () => button("Return to story")!.click())
  await render({ questFlags: ["dock_thug_done"] })
  expect(button("Fight Dock thug")).toBeUndefined()
})

it("can resync an uncertain turn without submitting it again", async () => {
  const combat = encounter()
  await render({ explore: { combat: serializeExploreCombatState(combat) } })
  turn.mockRejectedValueOnce(new Error("STALE_COMBAT"))
  await React.act(async () => button("Cantrip")!.click())
  expect(document.querySelector('[role="alert"]')?.textContent).toMatch(/confirm/i)
  await React.act(async () => button("Reload saved fight")!.click())
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(turn).toHaveBeenCalledTimes(1)
  expect(document.querySelector('[role="alert"]')).toBeNull()
})

it("does not show a different player's active encounter or actions", async () => {
  const combat = { ...encounter(), ownerPlayerId: "another-seat" }
  await render({ explore: { combat: serializeExploreCombatState(combat) } })
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(button("Fight Dock thug")).toBeUndefined()
})
