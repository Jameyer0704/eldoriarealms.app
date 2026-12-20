// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { CharacterCreator } from "@/components/character-creator"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import { HERO_ARCHETYPES, heroAppearance } from "@/lib/game/hero-archetypes"
import { LINEAGE_LABELS, lineageToCharacterRace, presetAppearance } from "@/lib/game/appearance"

vi.mock("@/app/actions/character-actions", () => ({
  createCharacter: vi.fn(),
}))
vi.mock("@/components/character-portrait-preview", () => ({ CharacterPortraitPreview: () => null }))
vi.mock("@/components/art/cached-art-image", () => ({ CachedArtImage: () => null }))

const PRESET_RACE = {
  enchantress: "Elf",
  scholar: "Elf",
  shadow: "Half-Elf",
  knight: "Human",
  wanderer: "Elf",
  devoted: "Aasimar",
} as const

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

it.each(Object.entries(PRESET_RACE))("keeps %s preset race %s", (id, race) => {
  expect(lineageToCharacterRace(presetAppearance(id).lineage)).toBe(race)
})

it("keeps advanced quick-build races unchanged", () => {
  const expected = {
    "tide-sorceress": "Elf",
    "briar-ranger": "Elf",
    "hearth-cleric": "Aasimar",
    "quiet-knife": "Half-Elf",
  } as const
  for (const [id, race] of Object.entries(expected)) {
    const hero = HERO_ARCHETYPES.find((row) => row.id === id)
    expect(hero).toBeTruthy()
    expect(heroAppearance(hero!).race).toBe(race)
  }
})

it("shows Enchantress review appearance as Half-Elf", async () => {
  await act(async () => {
    root.render(React.createElement(CharacterCreator, { sessionId: "s1", onComplete() {} }))
  })
  await click("The Enchantress")
  await click("Continue to appearance")
  await click("Customize")
  await click("Next")
  const appearance = Array.from(document.querySelectorAll("button")).find(
    (item) => item.getAttribute("aria-label") === "Edit appearance",
  )
  const raceRow = Array.from(document.querySelectorAll("button")).find(
    (item) => item.getAttribute("aria-label") === "Edit race",
  )
  expect(raceRow?.textContent).toContain("Half-Elf")
  expect(appearance?.textContent).toContain("Half-Elf")
  expect(appearance?.textContent).not.toContain("High Elf")
})

it.each(
  STORY_ARCHETYPES.filter((row) => row.id !== "enchantress").map(
    (row) => [row.title, row.id, row.preset.character_race] as const,
  ),
)("shows %s review lineage without hiding a race mismatch", async (title, id, race) => {
  await act(async () => {
    root.render(React.createElement(CharacterCreator, { sessionId: "s1", onComplete() {} }))
  })
  await click(title)
  await click("Continue to appearance")
  await click("Customize")
  await click("Next")
  const appearance = Array.from(document.querySelectorAll("button")).find(
    (item) => item.getAttribute("aria-label") === "Edit appearance",
  )
  const raceRow = Array.from(document.querySelectorAll("button")).find(
    (item) => item.getAttribute("aria-label") === "Edit race",
  )
  const lineageLabel = LINEAGE_LABELS[presetAppearance(id).lineage]
  const appearanceText = appearance?.textContent?.replace(/^AppearanceEdit/, "") ?? ""
  expect(raceRow?.textContent).toContain(race)
  expect(appearanceText.startsWith(lineageLabel)).toBe(true)
  if (lineageToCharacterRace(presetAppearance(id).lineage) !== race) {
    expect(appearanceText.startsWith(race)).toBe(false)
  }
})
