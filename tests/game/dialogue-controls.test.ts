// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { readTide } from "@/lib/game/tideglass"
import { courtLetter } from "@/lib/game/court-letter"
import { CourtThreads } from "@/components/game/court-threads"
import { QuayInterlude, quayAccount } from "@/components/game/quay-interlude"
import { StoryChoiceDeck } from "@/components/story-text/story-choice-deck"
import { StoryChoiceCards } from "@/components/story/story-choice-cards"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { CompanionCodex } from "@/components/game/companion-codex"
import { PowerSheet } from "@/components/game/power-sheet"
import { GrimoirePanel } from "@/components/grimoire/grimoire-panel"

const { act, createElement } = React
const save = readTide({ version: 1, moves: ["ferry", "align", "pact", "hide", "court"], die: 8 })!
let root: ReturnType<typeof createRoot>
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

function control(label: string) {
  const button = Array.from(document.querySelectorAll<HTMLElement>("button,summary")).find((el) =>
    el.textContent?.includes(label),
  )
  if (!button) throw new Error("Missing " + label)
  return button
}
async function typeReply(text: string) {
  const input = document.querySelector<HTMLInputElement>("form input")
  if (!input) throw new Error("Missing reply field")
  input.value = text
  await act(async () => input.form!.requestSubmit())
}
const click = (label: string) =>
  act(async () => {
    control(label).click()
  })

it("prefills the same companion and power drafts and respects unmet requirements", async () => {
  const prepare = vi.fn()
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  await act(async () => root.render(createElement(CompanionCodex, { memory, onSpeak: prepare })))
  await click("Speak with Miri Vale")
  await typeReply("speak with Miri Vale")
  expect(prepare.mock.calls.map(([text]) => text)).toEqual(
    Array(2).fill("I turn to Miri Vale and ask..."),
  )
  prepare.mockClear()
  await act(async () =>
    root.render(
      createElement(PowerSheet, {
        memory: {
          ...memory,
          knownPowerIds: ["rivervale_bridge_light", "rivervale_cellar_hide"],
          heldItemIds: [],
        },
        onComposeUse: prepare,
      }),
    ),
  )
  await click("Use Bridge Light Oath")
  await typeReply("Use Bridge Light Oath")
  await typeReply("Use Cellar Hide")
  expect(prepare.mock.calls.map(([text]) => text)).toEqual(Array(2).fill("I use Bridge Light Oath"))
})

it("casts the same prepared spell by label or button and keeps unavailable spells locked", async () => {
  const cast = vi.fn()
  const render = (spellSlots: number) =>
    act(async () =>
      root.render(
        createElement(GrimoirePanel, {
          knownSpellIds: ["sp_salt_veil"],
          spellSlots,
          onCast: cast,
        }),
      ),
    )
  await render(1)
  const button = document.querySelector<HTMLButtonElement>('button[aria-label^="Cast "]')!
  await act(async () => button.click())
  await typeReply(button.getAttribute("aria-label")!)
  expect(cast.mock.calls).toEqual([["sp_salt_veil"], ["sp_salt_veil"]])
  await render(0)
  await typeReply(button.getAttribute("aria-label")!)
  expect(cast).toHaveBeenCalledTimes(2)
  const tab = control("Spells")
  tab.focus()
  await act(async () => {
    tab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
  })
  expect(document.activeElement).toBe(control("Duet Magic"))
  expect(document.activeElement?.getAttribute("aria-selected")).toBe("true")
  await typeReply("Schools")
  expect(control("Schools").getAttribute("aria-selected")).toBe("true")
})

it("lets a player read both of Mara’s accounts by question or click", async () => {
  await act(async () => root.render(createElement(QuayInterlude, { save })))
  await click("A note beneath")
  await typeReply("Ask Mara about the ferry")
  const status = document.querySelector('[role="status"]')!
  expect(status.textContent).toContain(quayAccount(save, "ferry"))
  await typeReply("Read the other account")
  expect(status.textContent).toContain(quayAccount(save, "register"))
  await click("Ask Mara about the ferry")
  expect(status.textContent).toContain(quayAccount(save, "ferry"))
})

it("drafts only visible journal replies and protects the current draft", async () => {
  const draft = vi.fn()
  const render = (hasDraft = false) =>
    act(async () =>
      root.render(
        createElement(CourtThreads, {
          save,
          onDraft: draft,
          onReturn: vi.fn(),
          blocked: false,
          hasDraft,
        }),
      ),
    )
  await render()
  await click("Tideglass journal")
  await typeReply("Ask for time")
  expect(draft).not.toHaveBeenCalled()
  await typeReply("Letter from " + courtLetter(save)!.name)
  expect(control("Letter from").closest("details")?.open).toBe(true)
  await render(true)
  await typeReply("Ask for time")
  expect(draft).not.toHaveBeenCalled()
  await render()
  await typeReply("Ask for time")
  await vi.waitFor(() => expect(draft).toHaveBeenCalledWith(courtLetter(save)!.defer))
  expect(draft).toHaveBeenCalledOnce()
})

it.each(["deck", "cards"])(
  "matches offers in the %s by number and label after disclosure",
  async (variant) => {
    const choices = ["Stay here", "Ask Mara", "Leave", "Follow the bird"]
    const choose = vi.fn()
    await act(async () =>
      root.render(
        variant === "deck"
          ? createElement(StoryChoiceDeck, { choices, onChoice: choose })
          : createElement(StoryChoiceCards, { choices, onSelect: choose }),
      ),
    )
    await typeReply("4")
    expect(choose).not.toHaveBeenCalled()
    await typeReply("choose 2")
    await typeReply("More choices")
    expect(control("More choices").closest("details")?.open).toBe(true)
    await typeReply("Follow the bird")
    await click("Follow the bird")
    expect(choose.mock.calls).toEqual([["Ask Mara"], ["Follow the bird"], ["Follow the bird"]])
  },
)
