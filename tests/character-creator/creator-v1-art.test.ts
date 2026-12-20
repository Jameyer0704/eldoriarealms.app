import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { CHARACTER_RACES } from "@/lib/types"
import {
  archetypeIdToPresetThumbId,
  creatorV1AncestryCardSrc,
  creatorV1PublicPaths,
  CREATOR_V1_PRESET_IDS,
} from "@/lib/character-creator/creator-v1-art"

describe("creator v1 art manifest paths", () => {
  const paths = creatorV1PublicPaths()

  it("maps every CHARACTER_RACES id to an ancestry card src and file", () => {
    const missing: string[] = []
    for (const race of CHARACTER_RACES) {
      expect(creatorV1AncestryCardSrc(race)).toMatch(/^\/creator\/v1\/ancestry\/ancestry-/)
      const row = paths.ancestry.find((entry) => entry.race === race)
      if (!row || !fs.existsSync(path.join(process.cwd(), row.relative))) {
        missing.push(race)
      }
    }
    expect(missing).toEqual([])
  })

  it("ships preset thumbnails for all story archetype ids", () => {
    const missing: string[] = []
    for (const id of CREATOR_V1_PRESET_IDS) {
      if (!archetypeIdToPresetThumbId(id)) missing.push(id)
      const file = paths.presets.find((row) => row.id === id)
      if (!file || !fs.existsSync(path.join(process.cwd(), file.relative))) {
        missing.push(id)
      }
    }
    expect(missing).toEqual([])
  })

  it("ships option-pill icon files for every mapped creator id", () => {
    const missing: string[] = []
    for (const icon of paths.icons) {
      if (!fs.existsSync(path.join(process.cwd(), icon.relative))) {
        missing.push(icon.label)
      }
    }
    expect(missing).toEqual([])
  })

  it("ships the portrait placeholder frame", () => {
    expect(fs.existsSync(path.join(process.cwd(), paths.portraitPlaceholder))).toBe(true)
  })

  it("resolves extended hero ids to preset thumbs", () => {
    expect(archetypeIdToPresetThumbId("tide-sorceress")).toBe("enchantress")
    expect(archetypeIdToPresetThumbId("unknown-hero")).toBeNull()
  })
})