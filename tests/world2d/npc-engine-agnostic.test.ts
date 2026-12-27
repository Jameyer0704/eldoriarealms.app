import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = path.resolve(__dirname, "../..")

const ENGINE_AGNOSTIC = [
  "lib/world2d/npc/schedule.ts",
  "lib/world2d/npc/talk.ts",
  "lib/world2d/npc/runtime.ts",
  "lib/world2d/npc/behavior.ts",
  "lib/world2d/npc/parse.ts",
  "lib/world2d/npc/placement.ts",
  "lib/world2d/npc/context.ts",
  "lib/world2d/npc/proximity.ts",
  "lib/game/bonds/companions.ts",
  "lib/game/bonds/relationship-save.ts",
  "lib/game/bonds/companion-romance.ts",
]

describe("NPC and bond logic stays engine-agnostic", () => {
  it("keeps Phaser imports out of schedule, talk, runtime, and relationship modules", () => {
    for (const rel of ENGINE_AGNOSTIC) {
      const source = readFileSync(path.join(ROOT, rel), "utf8")
      expect(source, rel).not.toMatch(/from ["']phaser["']/)
      expect(source, rel).not.toMatch(/import type Phaser/)
    }
  })

  it("keeps Phaser NPC preload in the adapter", () => {
    const adapter = readFileSync(path.join(ROOT, "lib/world2d/npc/phaser-adapter.ts"), "utf8")
    expect(adapter).toMatch(/from ["']phaser["']/)
    expect(adapter).toMatch(/queueNpcSpriteLoads/)
  })
})
