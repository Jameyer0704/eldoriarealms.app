import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("quick glance markup", () => {
  it("prefills through the wave 15 handler and does not send", () => {
    const strip = read("components/game/quick-glance-strip.tsx")
    expect(strip).toMatch(/Quick glance/)
    expect(strip).toMatch(/min-h-\[44px\]/)
    expect(strip).toMatch(/text-base/)
    expect(strip).toMatch(/overflow-x-auto/)
    expect(strip).toMatch(/overflow-x-hidden/)
    expect(strip).toMatch(/min-w-0/)
    expect(strip).toMatch(/aria-expanded/)
    expect(strip).toMatch(/break-words/)
    expect(strip).not.toMatch(/handleSendAction|streamTurn|fetch\(|consumeInventoryItem|handleCastSpell|handleUseItem/)
    expect(strip).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("lib/game/quick-glance.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/<QuickGlanceStrip/)
    expect(board).toMatch(/onPrefill=\{prefillCompanionPrompt\}/)
    expect(board).toMatch(/buildQuickGlance/)
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setMobileDrawerOpen\(false\)/)
    expect(fn?.[0]).toMatch(/inputRef\.current\?\.focus\(\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
    expect(board).toMatch(/handleSendAction\(`I cast \$\{spell\}!`\)/)
  })
})