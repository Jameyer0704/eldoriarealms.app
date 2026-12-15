// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { HeroSteps } from "@/components/character/hero-steps"
import { tideStart, tideView } from "@/lib/game/tideglass"

vi.mock("@/components/character-portrait-preview", () => ({ CharacterPortraitPreview: () => null }))
vi.mock("@/components/art/cached-art-image", () => ({ CachedArtImage: () => null }))

let root: ReturnType<typeof createRoot>
async function review(tideglassOpening: boolean) {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const onBegin = vi.fn()
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => {
    root.render(
      React.createElement(HeroSteps, {
        archetypes: [{ id: "knight", title: "The Knight", tagline: "Keep your oath." }],
        submitting: false,
        tideglassOpening,
        onBegin,
        onAdvanced: vi.fn(),
        initialName: "Mira Vale",
        initialStep: 6,
      }),
    )
  })
  return onBegin
}

afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

it("offers the actual opening stakes on demand without choosing or saving", async () => {
  const onBegin = await review(true)
  const preview = document.querySelector<HTMLDetailsElement>('[aria-label="First scene"] details')!
  expect(preview.open).toBe(false)
  const summary = preview.querySelector("summary")!
  summary.focus()
  summary.click()
  expect(preview.open).toBe(true)
  expect(document.activeElement).toBe(summary)
  expect(preview.querySelector("button, a, input")).toBeNull()
  const choices = tideView(tideStart()).choices
  expect(choices.map((choice) => choice.id)).toEqual(["ferry", "writ"])
  expect(Array.from(preview.querySelectorAll("dt"), (node) => node.textContent)).toEqual(
    choices.map((choice) => choice.label),
  )
  expect(Array.from(preview.querySelectorAll("dd"), (node) => node.textContent)).toEqual(
    choices.map((choice) => choice.stake),
  )
  summary.click()
  expect(preview.open).toBe(false)
  expect(onBegin).not.toHaveBeenCalled()
})

it("keeps the Tideglass decision out of other hero reviews", async () => {
  await review(false)
  expect(document.body.textContent).not.toContain("Preview your first choice")
  expect(document.body.textContent).not.toContain("Wakeglass")
})
