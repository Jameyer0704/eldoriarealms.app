import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("companion codex markup", () => {
  it("speaks from both shells without sending a turn", () => {
    const panel = read("components/game/companion-codex.tsx")
    expect(panel).toMatch(/Companions you meet will be remembered here/)
    expect(panel).toMatch(/Speak with /)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/min-w-0/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).toMatch(/Affection/)
    expect(panel).toMatch(/Trust/)
    expect(panel).not.toMatch(/\.cue|handleSendAction|streamTurn|fetch\(|character-meta|lookVibe/)
    expect(panel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      const src = read(rel)
      expect(src).toMatch(/CompanionCodex/)
      expect(src).toMatch(/onSpeak=\{onSpeakCompanion\}/)
      expect(src.indexOf("<CompanionsPanel")).toBeLessThan(src.indexOf("<CompanionCodex"))
    }
    const board = read("components/game-board.tsx")
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setPlayerAction\(prompt\)/)
    expect(fn?.[0]).toMatch(/setMobileDrawerOpen\(false\)/)
    expect(fn?.[0]).toMatch(/inputRef\.current\?\.focus\(\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
    expect(read("components/hud/journal-panel.tsx")).toMatch(/grid-cols-4/)
  })
})