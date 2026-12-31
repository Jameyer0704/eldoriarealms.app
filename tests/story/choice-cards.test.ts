// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChoiceCards } from "@/components/story/choice-cards"
import { choicesFromLines } from "@/components/story/choice-paths"
import type { StoryChoice } from "@/components/story/types"

const { act, createElement } = React

const CHOICES: StoryChoice[] = [
  { path: "romantic", text: "Tell Nerissa you are glad she waited." },
  { path: "adventure", text: "Follow the lantern trail along the pier." },
  { path: "tactical", text: "Watch the watchman before you move." },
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

describe("ChoiceCards", () => {
  it("renders three prominent path cards", async () => {
    await act(async () =>
      root.render(createElement(ChoiceCards, { choices: CHOICES, onSelect: () => undefined })),
    )
    const cards = host.querySelectorAll("[data-choice-card='story-choice-card']")
    expect(cards).toHaveLength(3)
    expect(host.textContent).toMatch(/Romantic/)
    expect(host.textContent).toMatch(/Adventure/)
    expect(host.textContent).toMatch(/Tactical/)
    expect(host.textContent).toContain("Tell Nerissa you are glad she waited.")
  })

  it("calls onSelect with the chosen path card", async () => {
    const onSelect = vi.fn()
    await act(async () =>
      root.render(createElement(ChoiceCards, { choices: CHOICES, onSelect })),
    )
    const romantic = Array.from(host.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Tell Nerissa"),
    )
    await act(async () => romantic?.click())
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ path: "romantic" })
  })

  it("does not fire when disabled", async () => {
    const onSelect = vi.fn()
    await act(async () =>
      root.render(
        createElement(ChoiceCards, { choices: CHOICES, onSelect, disabled: true }),
      ),
    )
    const button = host.querySelector("button")
    expect(button?.disabled).toBe(true)
    await act(async () => button?.click())
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("never prints protocol text or internal ids on a card", async () => {
    await act(async () =>
      root.render(
        createElement(ChoiceCards, {
          choices: [
            {
              path: "romantic",
              text: 'Stay close\n__choices__:["x"] loc_harbor_docks',
            },
            CHOICES[1]!,
            CHOICES[2]!,
          ],
          onSelect: () => undefined,
        }),
      ),
    )
    expect(host.textContent).not.toContain("__choices__")
    expect(host.textContent).not.toContain("loc_harbor_docks")
  })
})

describe("choicesFromLines", () => {
  it("maps heart, wit, and risk stakes onto romantic, adventure, and tactical paths", () => {
    expect(
      choicesFromLines([
        "heart: Offer her the dry cloak",
        "wit: Ask what the letter hides",
        "risk: Leap the gap to the skiff",
      ]),
    ).toEqual([
      { path: "romantic", text: "Offer her the dry cloak" },
      { path: "adventure", text: "Ask what the letter hides" },
      { path: "tactical", text: "Leap the gap to the skiff" },
    ])
  })
})
