// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { CharacterCreator } from "@/components/character-creator"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"

const hero = vi.fn()
vi.mock("@/app/actions/character-actions", () => ({
  createCharacter: (...args: unknown[]) => hero(...args),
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
  hero.mockResolvedValue({ id: "p1", character_name: "saved" })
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

async function fillName(value: string) {
  const field = document.querySelector<HTMLInputElement>("#hero-name-quick")
  if (!field) throw new Error("Missing hero name field")
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

async function mount() {
  await act(async () => {
    root.render(React.createElement(CharacterCreator, { sessionId: "s1", onComplete() {} }))
  })
}

function savedName() {
  return hero.mock.calls[0]?.[0]?.character_name
}

it.each(STORY_ARCHETYPES.map((row) => [row.title, row.preset.label] as const))(
  "saves %s as %s when the preset name is left unchanged",
  async (title, label) => {
    await mount()
    await click(title)
    await click("Continue to appearance")
    expect(document.querySelector<HTMLInputElement>("#hero-name-quick")?.value).toBe(label)
    await click("Begin")
    expect(savedName()).toBe(label)
  },
)

it("keeps a typed hero name when Quick start saves the selected preset", async () => {
  await mount()
  await click("The Knight")
  await click("Continue")
  await fillName("Mira Vale")
  await click("Back")
  await click("Quick start")
  expect(savedName()).toBe("Mira Vale")
})

it("saves the hero name typed on the start screen when Quick start runs", async () => {
  await mount()
  await click("The Knight")
  const field = document.querySelector<HTMLInputElement>("#hero-name-start")
  if (!field) throw new Error("Missing start hero name field")
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Mira Vale")
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("Quick start")
  expect(savedName()).toBe("Mira Vale")
})

it("keeps a typed hero name when Play saves a preset card", async () => {
  await mount()
  await click("Continue")
  await fillName("Mira Vale")
  await click("Back")
  await click("Play")
  expect(savedName()).toBe("Mira Vale")
})

it("does not reset a typed hero name when the same preset card is selected again", async () => {
  await mount()
  await click("The Knight")
  await click("Continue")
  await fillName("Mira Vale")
  await click("Back")
  await click("The Knight")
  await click("Continue")
  expect(document.querySelector<HTMLInputElement>("#hero-name-quick")?.value).toBe("Mira Vale")
  await click("Begin")
  expect(savedName()).toBe("Mira Vale")
})
