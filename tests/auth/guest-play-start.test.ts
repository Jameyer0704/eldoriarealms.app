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
    expect(fn).toMatch(/attest\.guestUserId/)
    expect(fn).toMatch(/playTicket/)
    expect(fn).toMatch(/encodeGuestPlayTicket/)
  })

  it("propagates guest_play bootstrap through the game request", () => {
    const page = fs.readFileSync("app/game/[sessionId]/page.tsx", "utf8")
    expect(page).toMatch(/runWithPlayUserBootstrap/)
    expect(page).toMatch(/GUEST_PLAY_COOKIE/)
    expect(page).toMatch(/\/guest-play\?/)
    expect(fs.readFileSync("lib/auth.ts", "utf8")).toMatch(/readPlayUserBootstrap/)
    expect(fs.readFileSync("proxy.ts", "utf8")).toMatch(/guestPlayExchangeRedirect/)
    const exchange = fs.readFileSync("lib/auth/guest-play-exchange.ts", "utf8")
    expect(exchange).toMatch(/searchParams.delete\("guest_play"\)/)
    expect(exchange).toMatch(/httpOnly|GUEST_PLAY_COOKIE/)
  })

  it("passes the attested guest id into createGame when cookies are not readable yet", () => {
    const auth = fs.readFileSync("lib/auth.ts", "utf8")
    expect(auth).toMatch(/attestedGuestUserId/)
    expect(auth).toMatch(/verifyGuestUserIdForPlay/)
    const gameActions = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const fn = gameActions.slice(
      gameActions.indexOf("export async function createGameWithEmptyPlayer"),
      gameActions.indexOf("export async function setSessionContentMode"),
    )
    expect(fn).toMatch(/attestedGuestUserId\?: string/)
    expect(fn).toMatch(/requirePlayUser\([\s\S]*attestedGuestUserId/)
  })

  it("guest age gate does not chain a separate create call after attest", () => {
    const gate = fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")
    expect(gate).toMatch(/beginGuestSoloPlay/)
    expect(gate).not.toMatch(/attestGuestPlay/)
    expect(gate).toMatch(/onContinue\(result\.sessionId, result\.playTicket\)/)
  })

  it("lobby routes guest continue straight into the game session", () => {
    const lobby = fs.readFileSync("components/game-lobby.tsx", "utf8")
    expect(lobby).toMatch(/guest_play/)
    expect(lobby).toMatch(/window\.location\.assign/)
    expect(lobby).toMatch(/--eldoria-cookie-banner-height/)
    expect(lobby).toMatch(/dataset\.eldoriaOverlay/)
    expect(lobby).toMatch(/createPortal/)
    expect(fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")).toMatch(/overflow-y-auto/)
    expect(fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")).toMatch(/max-h-\[88dvh\]/)
  })
})