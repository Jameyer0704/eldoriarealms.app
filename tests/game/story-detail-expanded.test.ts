// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { StoryDetail } from "@/components/story-text/story-detail"

describe("StoryDetail", () => {
  it("shows the full body when defaultOpen is set", () => {
    const html = renderToStaticMarkup(
      React.createElement(StoryDetail, {
        summary: "First sentence.",
        body: "First sentence.\n\nDice line: 🎲 ROLL: d20+2 for Persuasion (DC 12)",
        defaultOpen: true,
      }),
    )
    expect(html).toContain("Persuasion")
    expect(html).not.toContain("Show more")
  })

  it("collapses older beats behind Show more", () => {
    const html = renderToStaticMarkup(
      React.createElement(StoryDetail, {
        summary: "First sentence.",
        body: "Hidden detail.",
        defaultOpen: false,
      }),
    )
    expect(html).toContain("Show more")
    expect(html).toContain("<details")
  })
})