import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const root = path.join(process.cwd())

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

describe("library UI markup", () => {
  it("uses 44px rows, motion classes, and keeps sensory out of alt", () => {
    const rowFiles = [
      "components/hud/inventory-panel.tsx",
      "components/game/library-codex.tsx",
      "components/game/quest-sheet.tsx",
      "components/game/power-sheet.tsx",
    ]
    for (const rel of rowFiles) {
      const src = read(rel)
      expect(src, rel).toMatch(/min-h-11/)
      expect(src, rel).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/i)
    }
    expect(read("components/hud/inventory-panel.tsx")).toMatch(/library-arrive/)
    expect(read("components/game/library-codex.tsx")).toMatch(/bond-swap/)
    expect(read("components/game/quest-sheet.tsx")).toMatch(/quest-done/)
    expect(read("components/hud/inventory-panel.tsx")).not.toMatch(/alt=.*sensory/i)
    expect(read("app/globals.css")).toMatch(/library-arrive/)
    expect(read("app/globals.css")).toMatch(/var\(--dur-court\)/)
  })
})