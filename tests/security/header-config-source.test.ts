import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("next header wiring", () => {
  it("applies the shared header array and leaves Stripe, auth, and uploads alone", () => {
    const config = read("next.config.mjs")
    expect(config).toMatch(/LAUNCH_SECURITY_HEADERS/)
    expect(config).toMatch(/source:\s*"\/:path\*"/)
    expect(config).toMatch(/bodySizeLimit:\s*"4mb"/)
    expect(config).toMatch(/poweredByHeader:\s*false/)
    expect(config).toMatch(/tunnelRoute:\s*"\/monitoring"/)
    expect(config).not.toMatch(/Content-Security-Policy|frame-ancestors/)
    const auth = read("app/api/auth/[...all]/route.ts")
    expect(auth).toMatch(/stripe\/webhook/)
    const sheet = read("components/billing/turn-upgrade-sheet.tsx")
    expect(sheet).toMatch(/EmbeddedCheckout/)
    const modal = read("components/game/in-game-upgrade-modal.tsx")
    expect(modal).toMatch(/EmbeddedCheckout/)
  })
})