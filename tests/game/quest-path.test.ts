// @vitest-environment jsdom
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, beforeAll, expect, it, vi } from "vitest"
import { HarborTrail, QuestPath } from "@/components/game/quest-path"
import { buildReaderJournal } from "@/lib/game/adventure-journal"
import { outingCode, type OutingAction } from "@/lib/game/harbor-outing"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { moveTide, readTide, tideStart, type TideSave } from "@/lib/game/tideglass"

beforeAll(() => {
  vi.stubGlobal("React", React)
})
afterAll(() => {
  vi.unstubAllGlobals()
})

function story() {
  return createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "story-first" })
}

function view(memory: StoryMemory | null) {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    React.createElement(QuestPath, {
      memory,
      quests: buildReaderJournal(memory).quests,
    }),
  )
  return node
}

function trip(save: TideSave, ...actions: OutingAction[]) {
  return actions.reduce((prev, action) => {
    const next = moveTide(prev, outingCode(action, prev.outing), () => 18)
    if (!next) throw new Error("Unavailable fixture action " + action)
    return next
  }, save)
}

function page(save: TideSave) {
  return renderToStaticMarkup(React.createElement(HarborTrail, { save }))
}

it("starts empty and advances the open quest one confirmed goal at a time", () => {
  expect(view(null).textContent).toContain("No quests yet")
  const memory = story()
  const [first, next] = memory.quests[0].objectives
  expect(view(memory).querySelector('[aria-current="step"]')?.textContent).toContain(first.text)
  first.done = true
  memory.lastChoice = { stake: "wit", text: "I returned the papers." }
  const root = view(memory)
  expect(root.querySelector("details[open] summary")?.textContent).toContain("1 of 2 done")
  expect(root.querySelector('[aria-current="step"]')?.textContent).toContain(next.text)
  expect(root.querySelector('[data-done="true"]')?.textContent).toContain(first.text)
  expect(root.textContent).toContain("I returned the papers.")
  next.done = true
  expect(view(memory).textContent).toContain("hasn’t closed this quest")
  memory.quests[0].status = "complete"
  expect(view(memory).querySelector("[aria-current]")).toBeNull()
  expect(view(memory).querySelector("summary")?.textContent).toContain("Complete")
})

it("prioritizes an active library pin without counting other marks or duplicate IDs", () => {
  const memory = story()
  memory.activeQuestId = "rivervale_lantern_debt"
  memory.doneObjectiveIds = [
    "rivervale_lantern_debt_1",
    "rivervale_lantern_debt_1",
    "hollow_names_2",
  ]
  const node = view(memory)
  expect(node.querySelector("summary")?.textContent).toContain("Lantern Bridge Debt")
  expect(node.querySelector("summary")?.textContent).toContain("1 of 3 done")
  expect(node.querySelector('[aria-current="step"]')?.textContent).toContain("Ask Gran Hesk")
  expect(node.querySelectorAll("details[open]")).toHaveLength(1)
  expect(node.querySelectorAll("summary")[1].textContent).toContain("0 of 2 done")
  expect(memory.quests).toHaveLength(1)
})

it("keeps an old save clean and derives duel advice and the charm only from the saved outing", () => {
  expect(page(tideStart())).toBe("")
  const visit = trip(tideStart(), "tavern")
  expect(page(visit)).toContain("Talk to Miri")
  const battle = trip(visit, "talk", "duel", "spark")
  expect(page(battle)).toContain("Your light 4/5")
  expect(page(battle)).toContain("Leaving resets the duel")
  expect(page(battle)).not.toContain("Starling charm")
  const left = trip(battle, "story")
  expect(page(left)).not.toContain("Your light")
  expect(page(left)).toContain("Miri showed you the mirror")
  const won = trip(battle, "spark", "story")
  const reopened = readTide(JSON.parse(JSON.stringify(won)))!
  expect(page(reopened)).toContain("Starling charm")
  expect(page(reopened)).toContain("Won the lantern duel")
  expect(page(reopened)).not.toContain("dance")
})

it("offers the garden promise only on its saved branch, then keeps the blossom at court", () => {
  const pact = readTide({ version: 1, moves: ["writ", "trade", "pact"] })!
  expect(page(trip(pact, "garden"))).not.toContain("dance")
  const dance = readTide({ version: 1, moves: ["writ", "trade", "dance"] })!
  const garden = trip(dance, "garden")
  expect(page(garden)).toContain("Take the offered hand to dance with Orren Vale")
  const returned = trip(garden, "dance", "story")
  const atCourt = readTide({ ...returned, moves: [...returned.moves, "restore", "court"] })!
  const node = view({ ...story(), tideglass: atCourt })
  const trail = node.querySelector('[aria-label="Harbor walks"]')
  expect(trail?.textContent).toContain("Pear blossom · A second dance with Orren Vale")
  expect(trail?.textContent).not.toContain("Go to the bar")
  expect(trail?.textContent).not.toContain("Quest waiting")
})

it("keeps the promised destination and keepsake after returning from the garden", () => {
  const opening = readTide({ version: 1, moves: ["ferry", "trade", "dance"] })!
  const garden = trip(opening, "garden", "dance")
  expect(page(garden)).toContain("Choose a promise")
  const voyage = trip(garden, "voyage")
  expect(page(voyage)).toContain("Harbor Docks")
  const reopened = readTide(trip(voyage, "story"))!
  expect(page(reopened)).toContain("Cove map")
  expect(page(reopened)).not.toContain("Choose a promise")
  expect(page(trip(garden, "vow"))).toContain("Blue teacup")
})
