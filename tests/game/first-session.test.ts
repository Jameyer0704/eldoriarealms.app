// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { GameRoom } from "@/components/game-room"
import { GameLobby } from "@/components/game-lobby"
import { chronicleForInstant } from "@/lib/game/daily-chronicle"
import { devThreadFixturePlayer, devThreadFixtureSession } from "@/lib/game/dev-thread-fixture"
import { tideStart } from "@/lib/game/tideglass"
import { toCampaignCard } from "@/lib/game/campaign-library"

const f = vi.hoisted(() => ({
  create: vi.fn(),
  push: vi.fn(),
  hero: vi.fn(),
  turn: vi.fn(),
  resume: vi.fn(),
  query: new URLSearchParams(),
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: f.push }),
  useSearchParams: () => f.query,
}))
vi.mock("@/app/actions/game-actions", () => ({
  createGameWithEmptyPlayer: f.create,
  resumeGameSession: f.resume,
}))
vi.mock("@/app/actions/character-actions", () => ({ createCharacter: f.hero }))
vi.mock("@/app/actions/tideglass-actions", () => ({ chooseTide: f.turn }))
vi.mock("@/components/game-board", () => ({ GameBoard: () => null }))
vi.mock("@/components/waiting-room", () => ({ WaitingRoom: () => null }))
vi.mock("@/components/game/campaign-library", () => ({ CampaignLibrary: () => null }))
vi.mock("@/components/auth/account-menu", () => ({ AccountMenu: () => null }))
vi.mock("@/components/legal/terms-reaccept-dialog", () => ({ TermsReacceptDialog: () => null }))
vi.mock("@/components/legal/site-footer", () => ({ SiteFooter: () => null }))
vi.mock("@/components/marketing/lobby-pricing-teaser", () => ({ LobbyPricingTeaser: () => null }))
vi.mock("@/components/character-portrait-preview", () => ({ CharacterPortraitPreview: () => null }))
vi.mock("@/components/art/cached-art-image", () => ({ CachedArtImage: () => null }))
vi.mock("@/lib/growth/funnel-client", () => ({ trackFunnel: vi.fn() }))
vi.mock("@/app/actions/dice-actions", () => ({ performAbilityScoreRolls: vi.fn() }))
vi.mock("@/components/onboarding", () => ({ Onboarding: () => null }))
vi.mock("next/link", () => ({ default: "a" }))

let root: ReturnType<typeof createRoot>
const act = React.act
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0)
    return 1
  })
  vi.stubGlobal("scrollTo", () => {})
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  f.query = new URLSearchParams()
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

const session = {
  ...devThreadFixtureSession(),
  story_memory: { starterScenarioId: "sunken-court", tideglass: tideStart() },
}
const hero = devThreadFixturePlayer()
const lobby = {
  signedIn: true,
  legalStatus: "unavailable" as const,
  recap: null,
  chronicle: chronicleForInstant(new Date("2026-12-01")),
}
function button(text: string) {
  const node = Array.from(document.querySelectorAll("button")).find((b) =>
    b.textContent?.includes(text),
  )
  if (!node) throw new Error("Missing button " + text)
  return node
}
const click = (text: string) => act(async () => button(text).click())

it("starts the selected solo prologue, saves a named preset and reaches its playable opening", async () => {
  f.create.mockResolvedValue(session)
  f.hero.mockRejectedValueOnce(new Error("private fixture detail")).mockResolvedValue(hero)
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  await click("Explore Tideglass")
  await click("Begin Tideglass")
  expect(f.create).toHaveBeenCalledWith(
    "Tideglass · The Sunken Court",
    true,
    false,
    expect.any(String),
    "sunken-court",
    undefined,
    true,
  )
  expect(f.push).toHaveBeenCalledWith("/game/" + session.id)
  const seat = { ...hero, character_name: null }
  await act(async () =>
    root.render(
      React.createElement(GameRoom, { session, currentPlayer: seat, allPlayers: [seat] }),
    ),
  )
  expect(button("Suggested for this tale").getAttribute("aria-pressed")).toBe("true")
  await click("Next")
  const field = document.querySelector('input[aria-label="Hero name"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      field,
      "Mira Vale",
    )
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("Review preset and play")
  await click("Begin")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain(
    "Your choices are still here",
  )
  expect(document.body.textContent).not.toContain("private fixture detail")
  await click("Retry save")
  expect(f.hero).toHaveBeenCalledTimes(2)
  expect(f.hero).toHaveBeenCalledWith(
    expect.objectContaining({ character_name: "Mira Vale", session_id: session.id }),
  )
  expect(document.querySelector("h1")?.textContent).toBe("Lantern Quay")
  expect(button("Cast off with Ysra")).toBeTruthy()
})

it("recovers a timed out decision using the same revision without presenting an unconfirmed save as current", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  f.turn
    .mockImplementationOnce(() => new Promise(() => {}))
    .mockResolvedValueOnce({ save: { version: 1, moves: ["ferry"] }, stale: true })
  await act(async () =>
    root.render(
      React.createElement(GameRoom, { session, currentPlayer: hero, allPlayers: [hero] }),
    ),
  )
  await click("Cast off")
  expect(button("Trust Orren").disabled).toBe(true)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(12001)
  })
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t confirm")
  expect(document.querySelector("header a")?.textContent).toBe("Exit")
  expect(button("Trust Orren").disabled).toBe(true)
  await click("Retry · Cast off")
  expect(f.turn.mock.calls[0]).toEqual(f.turn.mock.calls[1])
  expect(document.querySelector("h1")?.textContent).toBe("Tide Observatory")
  expect(document.body.textContent).toContain("latest saved choice")
})

it("offers a retry on a paused chapter without advancing it", async () => {
  f.resume.mockRejectedValueOnce(new Error("fixture"))
  await act(async () =>
    root.render(
      React.createElement(GameRoom, {
        session: { ...session, status: "paused" },
        currentPlayer: hero,
        allPlayers: [hero],
      }),
    ),
  )
  await click("Resume Tideglass")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t resume")
  expect(f.turn).not.toHaveBeenCalled()
  expect(button("Resume Tideglass").disabled).toBe(false)
})

it("keeps a malformed chapter away from both the narrator and the hero builder", async () => {
  const seat = { ...hero, character_name: null }
  const damaged = {
    ...session,
    story_memory: { ...session.story_memory, tideglass: { version: 1, moves: ["dive"] } },
  }
  await act(async () =>
    root.render(
      React.createElement(GameRoom, { session: damaged, currentPlayer: seat, allPlayers: [seat] }),
    ),
  )
  expect(document.querySelector("h1")?.textContent).toContain("Couldn’t read")
  expect(document.querySelector("a")?.getAttribute("href")).toBe("/")
  expect(f.turn).not.toHaveBeenCalled()
})

it("resumes the active saved hero without depending on a recap", async () => {
  const card = toCampaignCard({
    sessionId: session.id,
    name: session.name,
    status: "playing",
    ownerUserId: "u",
    viewerUserId: "u",
    memory: session.story_memory,
    characterName: "Mira",
    location: "Lantern Quay",
    portraitUrl: null,
    portraitAssetKey: null,
    scenarioLabel: null,
    turnCount: 0,
    lastPlayedAt: null,
    nowMs: 0,
  })
  await act(async () =>
    root.render(
      React.createElement(GameLobby, {
        ...lobby,
        initialCampaigns: [{ ...card, sessionId: "archived", archivedAt: "2026-12-02" }, card],
      }),
    ),
  )
  expect(document.querySelector("header a[href='/game/fixture-thread']")?.textContent).toBe(
    "Resume adventure",
  )
  expect(document.querySelector("header")?.textContent).toContain("0 of 4 decisions")
  expect(document.querySelector("header")?.textContent).toContain("Choose who carries the register.")
})

it("keeps creation failures recoverable without exposing internal messages", async () => {
  f.create.mockRejectedValueOnce(new Error("Synthetic backend error"))
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  await click("Begin a tale")
  await click("Begin Tideglass")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Check My Adventures")
  expect(document.body.textContent).not.toContain("Synthetic backend error")
  expect(button("Begin Tideglass").disabled).toBe(false)
  expect(f.push).not.toHaveBeenCalled()
})
