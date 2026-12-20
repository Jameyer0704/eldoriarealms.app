import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("satchel markup", () => {
  it("uses Satchel title, actions, and 44px targets", () => {
    const css = read("components/satchel/satchel.module.css")
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/min-width:\s*44px/)
    const panel = read("components/satchel/satchel-panel.tsx")
    expect(panel).toMatch(/Satchel/)
    expect(read("components/satchel/empty-satchel.tsx")).toMatch(/Your satchel is light/)
    expect(read("components/satchel/empty-satchel.tsx")).toMatch(/Wander out/)
    expect(read("lib/game/item-icons.ts")).toMatch(/empty-satchel\.webp/)
    expect(read("lib/game/item-icons.ts")).toMatch(/storyItemIconSrc/)
    const detail = read("components/satchel/item-detail-sheet.tsx")
    expect(detail).toMatch(/Give/)
    expect(detail).toMatch(/Use/)
    expect(detail).toMatch(/Inspect/)
    expect(detail).not.toMatch(/mature|nsfw|18\+|21\+/i)
    const inv = read("components/hud/inventory-panel.tsx")
    expect(inv).toMatch(/SatchelPanel/)
  })
})