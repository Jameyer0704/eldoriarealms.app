import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const dir = join(process.cwd(), "public/world/maps")

describe("world2d maps", () => {
  it("embed every tileset (Phaser cannot load external .tsj)", () => {
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".tmj"))) {
      const map = JSON.parse(readFileSync(join(dir, f), "utf8")) as { tilesets: Record<string, unknown>[] }
      expect(map.tilesets.length, f).toBeGreaterThan(0)
      for (const ts of map.tilesets) {
        expect(ts.source, `${f} ${String(ts.name)}`).toBeUndefined()
        expect(typeof ts.name).toBe("string")
        expect(typeof ts.tilecount).toBe("number")
      }
    }
  })
})
