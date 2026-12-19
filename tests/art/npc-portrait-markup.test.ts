import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { NpcPortrait } from "@/components/art/npc-portrait"

describe("NpcPortrait markup", () => {
  it("shows a painted monogram when no portrait path is available", () => {
    const html = renderToStaticMarkup(
      React.createElement(NpcPortrait, {
        name: "Ysra Venn",
        size: 44,
      }),
    )
    expect(html).toContain(">Y<")
    expect(html).toMatch(/monogram/i)
    expect(html).not.toContain("Sparkles")
    expect(html).not.toContain("lucide")
  })

  it("does not reference Sparkles when no slug is provided", () => {
    const html = renderToStaticMarkup(
      React.createElement(NpcPortrait, { name: "Mara", size: 44 }),
    )
    expect(html).toContain(">M<")
    expect(html).not.toContain("Sparkles")
  })
})