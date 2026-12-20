import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("mobile accessibility and image loading", () => {
  it("gives icon controls a name and a 44px hit area", () => {
    const sheet = read("components/ui/sheet.tsx")
    expect(sheet).toMatch(/aria-label="Close"/)
    expect(sheet).toMatch(/size-11/)
    expect(sheet).toMatch(/pr-14/)

    const map = read("components/world-map.tsx")
    expect(map).toMatch(/aria-pressed=\{mapView === "map"\}/)
    expect(map).toMatch(/min-h-11/)
    expect(map).not.toMatch(/min-h-8/)
    expect(map).not.toMatch(/className="h-7 w-7 p-0"/)
    expect(map).toMatch(/loading="lazy"/)
    expect(map).toMatch(/sizes=/)

    const inventory = read("components/hud/inventory-panel.tsx")
    expect(inventory).toMatch(/aria-expanded=\{expanded\}/)
    const vitality = read("components/hud/character-panel.tsx")
    expect(vitality).toMatch(/aria-label="What is Vitality\?"/)
    expect(vitality).toMatch(/min-h-11 min-w-11/)

    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/role="meter"/)
    expect(header).toMatch(/aria-label="Hit points"/)
    expect(header).toMatch(/aria-valuenow/)

    const scene = read("components/scene-image.tsx")
    expect(scene).toMatch(/aria-label="Regenerate scene art"/)
    expect(scene).toMatch(/aria-expanded=\{!collapsed\}/)
    expect(scene).toMatch(/loading="lazy"/)
    expect(scene).not.toMatch(/prompt/)
  })

  it("lazy-loads every fill image except the ones marked priority", () => {
    const art = read("components/art/cached-art-image.tsx")
    expect(art).toMatch(/loading="lazy"/)
    expect(art).toMatch(/priority/)
    const headerArt = read("components/game/scene-header-art.tsx")
    expect(headerArt).toMatch(/priority/)
    expect(headerArt).toMatch(/sizes="36px"/)
    expect(headerArt).not.toMatch(/formatAppearanceForPrompt|lookVibe/)
    expect(read("components/game/hero-portrait.tsx")).toMatch(/sizes=\{`\$\{size\}px`\}/)
    expect(read("components/game/continue-adventure-card.tsx")).toMatch(/sizes="48px"/)
    expect(read("components/hud/narration-panel.tsx")).toMatch(/sizes="\(max-width: 640px\) 44px, 56px"/)
    expect(read("components/character-creator/creator-flow.tsx")).toMatch(/min-h-11/)
    expect(read("components/landing/landing-hero.tsx")).toMatch(/fetchPriority="high"/)
    expect(read("components/landing/landing-hero.tsx")).toMatch(/sizes="100vw"/)
  })
})