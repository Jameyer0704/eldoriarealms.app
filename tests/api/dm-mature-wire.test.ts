import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("DM routes ignore client mature flags", () => {
  it("does not pass nsfwMode into sendPlayerAction", () => {
    expect(read("app/api/dm/route.ts")).not.toMatch(/nsfwMode/)
    expect(read("app/api/dm/narrate/route.ts")).not.toMatch(/nsfwMode/)
  })
})

describe("image routes use server-side mature-images wiring", () => {
  it("generate-scene plans steamy tier server-side", () => {
    const src = read("app/api/generate-scene/route.ts")
    expect(src).toMatch(/planSteamyImageGeneration/)
    expect(src).toMatch(/steamyImageEligibilityForUser/)
    expect(src).toMatch(/buildSceneSpec/)
    expect(src).toMatch(/runSceneImagePipeline/)
    expect(src).toMatch(/resolveSceneImageModel/)
    expect(src).toMatch(/No nudity, no sexual acts/)
    expect(src).not.toMatch(/matureMode &&/)
    expect(src).not.toMatch(/generateOpenRouterImage/)
    expect(src).not.toMatch(/generateText/)
  })

  it("generate-portrait tiers cache keys", () => {
    const src = read("app/api/generate-portrait/route.ts")
    expect(src).toMatch(/buildImageTierCacheKey/)
    expect(src).toMatch(/planSteamyImageGeneration/)
    expect(src).toMatch(/resolveSceneImageModel/)
    expect(src).not.toMatch(/getOrCreateGeneratedArt/)
  })
})