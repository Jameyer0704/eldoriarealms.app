import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("guest play start (P0 regression)", () => {
  it("starts solo play in the same server action as guest attestation", () => {
    const guestActions = fs.readFileSync("app/actions/guest-actions.ts", "utf8")
    expect(guestActions).toMatch(/export async function beginGuestSoloPlay/)
    const fn = guestActions.slice(
      guestActions.indexOf("export async function beginGuestSoloPlay"),
      guestActions.indexOf("export async function readGuestTurnUsage"),
    )
    expect(fn).toMatch(/await attestGuestPlay/)
    expect(fn).toMatch(/await createGameWithEmptyPlayer/)
  })

  it("guest age gate does not chain a separate create call after attest", () => {
    const gate = fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")
    expect(gate).toMatch(/beginGuestSoloPlay/)
    expect(gate).not.toMatch(/attestGuestPlay/)
    expect(gate).toMatch(/onContinue\(result\.sessionId\)/)
  })

  it("lobby routes guest continue straight into the game session", () => {
    const lobby = fs.readFileSync("components/game-lobby.tsx", "utf8")
    expect(lobby).toMatch(/router\.push\(`\/game\/\$\{sessionId\}/)
    expect(lobby).toMatch(/--eldoria-cookie-banner-height/)
  })
})