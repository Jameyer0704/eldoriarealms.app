import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("signed-in account gate", () => {
  it("does not create an anonymous user", () => {
    const src = read("lib/auth.ts")
    const start = src.indexOf("export async function getUserId")
    const end = src.indexOf("export async function getCurrentUser")
    const fn = src.slice(start, end)
    expect(fn).toMatch(/requireSignedInAccount/)
    expect(fn).not.toMatch(/db\.insert|anonymous\.eldoria|cookieStore\.set|randomUUID/)
    expect(src).toMatch(/class AuthRequiredError/)
    expect(src).toMatch(/AUTH_REQUIRED/)
    const gateStart = src.indexOf("export async function requireSignedInAccount")
    const gateEnd = src.indexOf("export async function getUserId", gateStart)
    const gate = src.slice(gateStart, gateEnd)
    expect(gate.indexOf("getAuthSession")).toBeGreaterThan(-1)
    expect(gate).not.toMatch(/getUserId/)
  })

  const routes: { file: string; before: string }[] = [
    { file: "app/api/dm/route.ts", before: "sendPlayerAction" },
    { file: "app/api/dm/narrate/route.ts", before: "sendPlayerAction" },
    { file: "app/api/dm/stream/route.ts", before: "streamGameStoryOpening" },
    { file: "app/api/generate-scene/route.ts", before: "generateText" },
    { file: "app/api/generate-portrait/route.ts", before: "getOrCreateGeneratedArt" },
    { file: "app/api/art/[assetKey]/route.ts", before: "getArtImagePayload" },
    { file: "app/api/game/[sessionId]/events/route.ts", before: "from(players)" },
    { file: "app/api/game/[sessionId]/broadcast/route.ts", before: "from(players)" },
    { file: "app/api/game/[sessionId]/export/route.ts", before: "checkRateLimit" },
  ]

  it("returns 401 before any token spend", () => {
    for (const route of routes) {
      const src = read(route.file)
      const handlerStart = src.indexOf("export async function")
      const handler = handlerStart >= 0 ? src.slice(handlerStart) : src
      const gate = handler.indexOf('code: "AUTH_REQUIRED"')
      const status = handler.indexOf("status: 401")
      const spend = handler.indexOf(route.before)
      expect(gate, route.file).toBeGreaterThan(-1)
      expect(status, route.file).toBeGreaterThan(-1)
      expect(gate, route.file).toBeLessThan(spend)
    }
    const tts = read("app/api/tts/route.ts")
    expect(tts).toMatch(/status: 410/)
    expect(tts).not.toMatch(/generateText|generateOpenRouterImage/)
    const engine = read("app/actions/game-engine-actions.ts")
    const processStart = engine.indexOf("async function processPlayerAction")
    const processEnd = engine.indexOf("export async function prepareGameStoryOpening")
    const processFn = engine.slice(processStart, processEnd)
    expect(processFn.indexOf("requireSignedInAccount")).toBeGreaterThan(-1)
    expect(processFn.indexOf("requireSignedInAccount")).toBeLessThan(processFn.indexOf("checkAiQuota"))
    expect(processFn).not.toMatch(/getUserId\(/)
  })
})