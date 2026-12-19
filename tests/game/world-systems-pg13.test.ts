import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

const OWNED = [
  "lib/game/locations.ts",
  "lib/game/gift-flow.ts",
  "lib/content/story-items.ts",
  "components/locations/location-scene.tsx",
  "components/satchel/satchel-panel.tsx",
]

describe("stream F public copy", () => {
  it("does not name adult content settings", () => {
    const banned = /mature|nsfw|18\+|21\+/i
    for (const rel of OWNED) {
      const text = fs.readFileSync(path.join(process.cwd(), rel), "utf8")
      expect(text).not.toMatch(banned)
    }
  })
})