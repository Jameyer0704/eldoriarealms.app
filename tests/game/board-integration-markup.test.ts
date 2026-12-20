import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("H2 board integration mount", () => {
  it("mounts SceneStage, story text, grimoire, and boss band on the play board", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/BoardLivingScene/)
    expect(board).toMatch(/BoardPlayLayout/)
    expect(board).toMatch(/BoardToolPanels/)
    expect(board).toMatch(/BoardCreatorEntry/)
    expect(board).not.toMatch(/<StoryStage/)
    expect(read("components/game/board-scene-band.tsx")).toMatch(/SceneStage/)
  })

  it("uses cartoon plates with object-fit cover and day\/night crossfade", () => {
    const band = read("components/game/board-scene-band.tsx")
    expect(band).toMatch(/preferMobilePlate=\{false\}/)
    expect(band).toMatch(/cartoonPlateVariantForLocation/)
    expect(read("components/scene/scene-stage.module.css")).toMatch(/object-fit:\s*cover/)
    expect(read("components/scene/scene-stage.tsx")).toMatch(/TIME_CROSSFADE_MS/)
  })

  it("wires Lyra cartoon portrait paths for known NPC ids", () => {
    const portraits = read("components/game/board-cartoon-portraits.ts")
    expect(portraits).toMatch(/\/assets\/cartoon\/portraits/)
    expect(portraits).toMatch(/nerissa-solis/)
    expect(portraits).toMatch(/cassian-valen/)
  })

  it("narration layout mounts StoryBeatView", () => {
    const layout = read("components/hud/narration-layout.tsx")
    expect(layout).toMatch(/StoryBeatView/)
    expect(read("components/hud/narration-panel.tsx")).toMatch(/NarrationLayout/)
  })

  it("keeps play shell overflow safe on game layout", () => {
    const gameLayout = read("app/game/[sessionId]/layout.tsx")
    expect(gameLayout).toMatch(/overflow-x-hidden/)
    expect(read("components/game/board-shell.module.css")).toMatch(/prefers-reduced-motion/)
    expect(read("components/game/board-creator-entry.tsx")).toMatch(/min-h-11/)
  })

  it("exposes a dev board mount preview", () => {
    expect(read("app/dev/board-mount/page.tsx")).toMatch(/Board mount preview/)
    expect(read("app/dev/board-mount/page.tsx")).toMatch(/GrimoirePanel/)
    expect(read("app/dev/board-mount/page.tsx")).toMatch(/JournalPanel/)
    expect(read("app/dev/board-mount/page.tsx")).toMatch(/SatchelPanel/)
  })
})