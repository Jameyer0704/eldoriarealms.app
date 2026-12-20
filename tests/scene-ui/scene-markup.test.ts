import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("scene animation UI (batch-09 §4)", () => {
  it("keeps ambient and drift styles in a scene CSS module", () => {
    const css = read("components/scene/scene-stage.module.css")
    expect(css).toMatch(/scene-drift-bg/)
    expect(css).toMatch(/scene-flicker/)
    expect(css).toMatch(/scene-water/)
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).not.toMatch(/globals/)
    const globals = read("app/globals.css")
    expect(globals).not.toMatch(/scene-drift-bg/)
  })

  it("exports SceneStage and ScenePortrait for H2 mount", () => {
    const index = read("components/scene/index.ts")
    expect(index).toMatch(/export \{ SceneStage \}/)
    expect(index).toMatch(/export \{ ScenePortrait \}/)
    const stage = read("components/scene/scene-stage.tsx")
    expect(stage).toMatch(/data-testid="scene-stage"/)
    expect(stage).toMatch(/scene-stage\.module\.css/)
    expect(stage).not.toMatch(/game-board/)
  })

  it("uses object-fit cover on plate images", () => {
    const css = read("components/scene/scene-stage.module.css")
    expect(css).toMatch(/object-fit:\s*cover/)
    const stack = read("components/scene/scene-plate-stack.tsx")
    expect(stack).toMatch(/plateImage/)
  })

  it("portrait idle loops use CSS module breathing and blink overlay", () => {
    const portraitCss = read("components/scene/scene-portrait.module.css")
    expect(portraitCss).toMatch(/scene-portrait-breath/)
    expect(portraitCss).toMatch(/3\.2s/)
    const portrait = read("components/scene/scene-portrait.tsx")
    expect(portrait).toMatch(/blinkSrc/)
    expect(portrait).toMatch(/MOOD_CROSSFADE_MS/)
    expect(portrait).toMatch(/prefers-reduced-motion|styles\.reduced/)
  })

  it("pauses motion when hidden via IntersectionObserver", () => {
    const hook = read("components/scene/use-scene-motion.ts")
    expect(hook).toMatch(/IntersectionObserver/)
    expect(hook).toMatch(/visibilitychange/)
  })

  it("mounts SceneStage through the board scene band (H2)", () => {
    const band = read("components/game/board-scene-band.tsx")
    expect(band).toMatch(/SceneStage/)
    expect(read("components/game/board-living-scene.tsx")).toMatch(/BoardSceneBand/)
  })
})