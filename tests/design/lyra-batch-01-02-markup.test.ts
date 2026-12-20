import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("Lyra batches 01–02 markup", () => {
  const globals = read("app/globals.css")
  const dock = read("components/shell/play-bottom-dock.tsx")
  const shell = read("components/shell/eldoria-app-shell.tsx")
  const glassSheet = read("components/shell/glass-bottom-sheet.tsx")
  const dialogueFrame = read("components/dialogue/dialogue-glass-frame.tsx")
  const storyDialogue = read("components/story-text/story-dialogue.tsx")
  const speakerChip = read("components/dialogue/speaker-chip.tsx")
  const bondCard = read("components/bonds/bond-card.tsx")
  const cartoonPortrait = read("components/bonds/cartoon-portrait.ts")
  const bondsEmpty = read("components/bonds/bonds-empty.tsx")
  const emptyStates = read("components/empty-states/index.ts")
  const narration = read("components/hud/narration-layout.tsx")
  const bondsCss = read("components/bonds/bonds.module.css")
  const shellCss = read("components/shell/shell.module.css")

  it("adds v2 motion tokens and button/toast utilities", () => {
    expect(globals).toContain("--el-ease-pop")
    expect(globals).toContain("--el-ease-snap")
    expect(globals).toContain("--el-outline")
    expect(globals).toMatch(/\.el-btn-primary/)
    expect(globals).toMatch(/\.el-toast/)
    expect(globals).toMatch(/\.el-skeleton/)
  })

  it("ships mobile shell dock with Map tab and glass sheet primitive", () => {
    expect(shell).toContain("eldoria-app-shell")
    expect(dock).toContain('label: "Map"')
    expect(dock).not.toContain("Quest")
    expect(shellCss).toMatch(/min-height:\s*64px/)
    expect(shellCss).toMatch(/max-height:\s*88dvh/)
    expect(glassSheet).toContain("Escape")
  })

  it("uses cartoon portrait paths in bonds and dialogue", () => {
    expect(cartoonPortrait).toContain("/assets/cartoon/portraits")
    expect(bondCard).toContain("CartoonPortraitFrame")
    expect(bondCard).toContain("portraitMoodFromMeters")
    expect(speakerChip).toContain("CartoonPortraitFrame")
    expect(storyDialogue).toContain("SpeakerChip")
    expect(dialogueFrame).toContain("dialogue-glass-frame")
    expect(narration).toContain("DialogueGlassFrame")
    expect(bondsCss).toMatch(/portraitFrame/)
    expect(bondsCss).toMatch(/1\.5px #c68a45/)
  })

  it("uses Wren empty-state export and bonds copy", () => {
    expect(emptyStates).toContain("EmptyState")
    expect(bondsEmpty).toContain("No one has taken your measure yet.")
    expect(bondsEmpty).toMatch(/emptyVignette/)
  })
})