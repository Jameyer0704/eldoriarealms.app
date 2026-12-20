import { existsSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const CAPTURE_LIMIT_BYTES = 250 * 1024
const captures = [
  "docs/world2d/capture/world2d-walk-collide-door.gif",
  "docs/world2d/capture/world2d-walk-collide-door.webm",
]

describe("world2d capture assets", () => {
  it("keeps walk capture GIF and webm out of the repo or under 250 KB", () => {
    for (const relative of captures) {
      const file = path.join(process.cwd(), relative)
      if (!existsSync(file)) continue
      expect(statSync(file).size, relative).toBeLessThanOrEqual(CAPTURE_LIMIT_BYTES)
    }
  })
})
