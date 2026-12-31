import { readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { AUDIO_CLIPS, FIRST_LOAD_CLIP_IDS, clipUrl } from "@/lib/audio/catalog"

const ROOT = process.cwd()

describe("game audio assets", () => {
  it("ships OGG plus AAC for every catalog clip and records CC0 sources", () => {
    const licenses = readFileSync(join(ROOT, "public/audio/LICENSES.md"), "utf8")
    expect(licenses).toMatch(/CC0/)
    expect(licenses).not.toMatch(/Sonniss/i)
    for (const clip of AUDIO_CLIPS) {
      for (const ext of ["ogg", "m4a"] as const) {
        const file = join(ROOT, "public", clipUrl(clip, ext).slice(1))
        expect(statSync(file).size, file).toBeGreaterThan(400)
        expect(licenses, clip.id).toContain(clipUrl(clip, ext).replace("/audio/", ""))
      }
      expect(licenses).toContain(clip.sourceUrl)
    }
  })

  it("keeps the first-load OGG set and AAC set at 2 MB or less", () => {
    for (const ext of ["ogg", "m4a"] as const) {
      const bytes = FIRST_LOAD_CLIP_IDS.reduce((sum, id) => {
        const clip = AUDIO_CLIPS.find((entry) => entry.id === id)
        if (!clip) throw new Error(`missing first-load clip ${id}`)
        return sum + statSync(join(ROOT, "public", clipUrl(clip, ext).slice(1))).size
      }, 0)
      expect(bytes).toBeLessThanOrEqual(2 * 1024 * 1024)
    }
  })
})
