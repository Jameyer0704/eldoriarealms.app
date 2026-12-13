import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("rewind does not refund", () => {
  it("never touches credits, audit rows, or the spend breaker", () => {
    const src = read("app/actions/rewind-actions.ts")
    expect(src).not.toMatch(/refundCredits|spendCredits|grantCredits|recordAiCall|evaluateSpendBreaker|aiAuditLog|gameEngineOutputs/)
    expect(src).toMatch(/rewindLastTurn/)
    expect(src).toMatch(/moderation_report/)
  })

  it("captures a snapshot only on a real player action and hides it from the model", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/nestTurnSnapshot/)
    expect(engine).toMatch(/lastTurn'->>'capturedAt'/)
    const updater = read("lib/ai/story-memory-updater.ts")
    expect(updater).toMatch(/memoryWithoutTurnSnapshot/)
    const opener = engine.slice(
      engine.indexOf("export async function prepareGameStoryOpening"),
      engine.indexOf("export async function streamGameStoryOpening"),
    )
    expect(opener).not.toMatch(/lastTurn/)
  })

  it("still runs the spend breaker after credit spend", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const turn = engine.slice(engine.indexOf("const quota = await checkAiQuota"), engine.indexOf("const auditKind"))
    expect(turn.indexOf("evaluateSpendBreaker")).toBeGreaterThan(turn.indexOf("spendCredits"))
  })
})