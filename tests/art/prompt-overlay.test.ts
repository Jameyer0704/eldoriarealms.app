import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

const root = process.cwd()

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

const COMPONENT_FILES = [
  "components/scene-image.tsx",
  "components/art/cached-art-image.tsx",
  "components/game/scene-header-art.tsx",
  "components/motion/art-ken-burns.tsx",
  "components/game/hero-portrait.tsx",
  "components/game/capture-keepsake-button.tsx",
  "components/game/share-keepsake-button.tsx",
]

const PROMPT_IN_UI = /\{imagePrompt\}|\{artPrompt\}|\{[^}]*\.prompt\}|alt=\{[^}]*(prompt|artPrompt)/

describe("art prompt overlay", () => {
  for (const rel of COMPONENT_FILES) {
    it(`${rel} does not surface prompt text in the UI`, () => {
      expect(read(rel), rel).not.toMatch(PROMPT_IN_UI)
    })
  }

  it("scene-header keeps appearance text in portrait alt only", () => {
    const src = read("components/game/scene-header-art.tsx")
    expect(src).toContain("portraitAltDetail")
    expect(src).not.toMatch(/lookLine.*line-clamp|>\s*\{hero\.(lookLine|portraitAltDetail)/)
  })

  it("scene-image does not keep imagePrompt state", () => {
    const src = read("components/scene-image.tsx")
    expect(src).not.toContain("setImagePrompt")
    expect(src).not.toContain("imagePrompt")
  })

  it("generate-scene success JSON is imageUrl only", () => {
    const src = read("app/api/generate-scene/route.ts")
    expect(src).not.toContain("prompt: imagePrompt")
    expect(src).not.toMatch(/interface ImageGenerationResponse[\s\S]*prompt:\s*string/)
  })
})