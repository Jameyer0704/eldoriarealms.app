// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StoryFeed } from "@/components/story/story-feed"
import type { StoryFeedEntry } from "@/components/story/types"

const { act, createElement } = React

const HISTORY: StoryFeedEntry[] = [
  {
    kind: "narration",
    id: "n1",
    text: "Harbor lanterns sway over wet planks. Nerissa waits by the gangplank.",
  },
  {
    kind: "player",
    id: "p1",
    text: "I walk over and greet Nerissa.",
  },
  {
    kind: "narration",
    id: "n2",
    text: '"You kept the letter," Nerissa says, her voice low against the tide.',
    speaker: {
      name: "Nerissa Solis",
      portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-neutral.webp",
    },
    roll: {
      natural: 16,
      modifier: 3,
      total: 19,
      dc: 14,
      skill: "Persuasion",
      outcome: "success",
    },
  },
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

async function renderFeed(
  props: Partial<React.ComponentProps<typeof StoryFeed>> = {},
) {
  await act(async () =>
    root.render(
      createElement(StoryFeed, {
        entries: HISTORY,
        ...props,
      }),
    ),
  )
}

describe("StoryFeed", () => {
  it("renders narration in a readable story log", async () => {
    await renderFeed()
    expect(host.textContent).toContain("Harbor lanterns sway over wet planks.")
    expect(host.querySelector("[data-testid='story-feed']")).toBeTruthy()
    expect(host.querySelector("[role='log']")).toBeTruthy()
  })

  it("separates player actions from narration visually", async () => {
    await renderFeed()
    const player = host.querySelector("[data-story-kind='player']")
    const narration = host.querySelector("[data-story-kind='narration']")
    expect(player).toBeTruthy()
    expect(narration).toBeTruthy()
    expect(player?.textContent).toContain("I walk over and greet Nerissa.")
    expect(player?.textContent).toMatch(/You/)
    expect(player?.className).not.toBe(narration?.className)
  })

  it("shows an inline d20 roll pill with the natural result", async () => {
    await renderFeed()
    const pill = host.querySelector("[data-testid='d20-roll-pill']")
    expect(pill).toBeTruthy()
    expect(pill?.textContent).toMatch(/16/)
    expect(pill?.textContent).toMatch(/19/)
    expect(pill?.getAttribute("aria-label") ?? pill?.textContent).toMatch(/Persuasion|d20|Natural/i)
  })

  it("shows an inline NPC portrait badge for dialogue", async () => {
    await renderFeed()
    const badge = host.querySelector("[data-testid='npc-portrait-badge']")
    expect(badge).toBeTruthy()
    expect(badge?.textContent).toContain("Nerissa Solis")
    const img = badge?.querySelector("img")
    expect(img?.getAttribute("src")).toContain("portrait-nerissa-solis")
    expect(img?.getAttribute("alt")).toMatch(/Nerissa/)
  })

  it("appends streaming narration without dropping history", async () => {
    await renderFeed({ streamingText: "The tide answers with a hush of foam." })
    expect(host.textContent).toContain("Harbor lanterns sway over wet planks.")
    expect(host.textContent).toContain("The tide answers with a hush of foam.")
    expect(host.querySelector("[data-streaming='true']")).toBeTruthy()
  })

  it("never renders __choices__ protocol text or internal ids", async () => {
    await renderFeed({
      entries: [
        {
          kind: "narration",
          id: "evt_secret",
          text: 'She nods.\n__choices__:["Stay","Leave","Wait"] loc_harbor_docks Explore talk',
        },
      ],
    })
    expect(host.textContent).toContain("She nods.")
    expect(host.textContent).not.toContain("__choices__")
    expect(host.textContent).not.toContain("loc_harbor_docks")
    expect(host.textContent).not.toMatch(/Explore talk/i)
    expect(host.textContent).not.toContain("evt_secret")
  })

  it("renders the full history in read mode and never goes blank", async () => {
    await renderFeed({ mode: "read" })
    expect(host.textContent).toContain("Harbor lanterns sway over wet planks.")
    expect(host.textContent).toContain("I walk over and greet Nerissa.")
    expect(host.textContent).toContain("You kept the letter")
    expect(host.textContent).toContain("Nerissa says")
    expect(host.querySelector("[data-testid='story-feed']")?.getAttribute("data-mode")).toBe(
      "read",
    )
    expect(host.querySelector("[data-testid='story-feed']")?.textContent?.trim().length).toBeGreaterThan(
      20,
    )
  })

  it("uses Fraunces and generous leading on story prose", async () => {
    await renderFeed()
    const css = await import("node:fs").then((fs) =>
      fs.readFileSync("components/story/story.module.css", "utf8"),
    )
    expect(css).toMatch(/Fraunces/)
    expect(css).toMatch(/line-height:\s*1\.(7|8)/)
  })
})
