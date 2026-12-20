// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { CharacterCreator } from "@/components/character-creator"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import {
  lineageForCharacterRace,
  lineageToCharacterRace,
  presetAppearance,
} from "@/lib/game/appearance"

vi.mock("@/app/actions/character-actions", () => ({
  createCharacter: vi.fn(),
}))
vi.mock("@/components/character-portrait-preview", () => ({ CharacterPortraitPreview: () => null }))
vi.mock("@/components/art/cached-art-image", () => ({ CachedArtImage: () => null }))

let root: ReturnType<typeof createRoot>
const act = React.act

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("scrollTo", () => {})
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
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

function button(text: string) {
  const node = Array.from(document.querySelectorAll("button")).find((item) =>
    (item.textContent || "").includes(text),
  )
  if (!node) throw new Error("Missing button " + text)
  return node
}

const click = (text: string) => act(async () => button(text).click())

it.each(STORY_ARCHETYPES.map((row) => [row.title, row.id, row.preset.character_race] as const))(
  "matches %s appearance lineage to saved race %s",
  (title, id, race) => {
    const appearance = presetAppearance(id)
    expect(appearance.lineage).toBe(lineageForCharacterRace(race))
    if (race === "Human" || race === "Elf" || race === "Half-Elf" || race === "Tiefling" || race === "Aasimar") {
      expect(lineageToCharacterRace(appearance.lineage)).toBe(race)
    }
    expect(title.length).toBeGreaterThan(0)
  },
)

it.each(STORY_ARCHETYPES.map((row) => [row.title, row.preset.character_race] as const))(
  "shows %s review appearance as %s",
  async (title, race) => {
    await act(async () => {
      root.render(React.createElement(CharacterCreator, { sessionId: "s1", onComplete() {} }))
    })
    await click(title)
    await click("Continue to appearance")
    await click("Customize")
    await click("Next")
    const appearance = Array.from(document.querySelectorAll("button")).find((item) =>
      (item.getAttribute("aria-label") || "") === "Edit appearance",
    )
    expect(appearance?.textContent).toContain(race)
    expect(appearance?.textContent).not.toContain("High Elf")
    const raceRow = Array.from(document.querySelectorAll("button")).find((item) =>
      (item.getAttribute("aria-label") || "") === "Edit race",
    )
    expect(raceRow?.textContent).toContain(race)
  },
)
