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
import { coachStorageKey } from "@/lib/game/coach-marks"

const f = vi.hoisted(() => ({
  create: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  hero: vi.fn(),
  turn: vi.fn(),
  board: vi.fn(),
  opening: vi.fn(),
  request: vi.fn(),
  resume: vi.fn(),
  query: new URLSearchParams(),
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: f.push, refresh: f.refresh }),
  useSearchParams: () => f.query,
}))
vi.mock("@/app/actions/game-actions", () => ({
  createGameWithEmptyPlayer: f.create,
  resumeGameSession: f.resume,
  prepareGameStoryOpening: f.opening,
}))
vi.mock("@/app/actions/character-actions", () => ({ createCharacter: f.hero }))
vi.mock("@/app/actions/tideglass-actions", () => ({ chooseTide: f.turn }))
vi.mock("@/components/game-board", () => ({
  GameBoard(props: React.ComponentProps<typeof import("@/components/game-board").GameBoard>) {
    f.board(props)
    return React.createElement(
      "main",
      { "aria-label": "AI story" },
      props.onQuest && React.createElement("button", { onClick: () => props.onQuest?.("") }, "Quest & map"),
    )
  },
}))
vi.mock("@/components/waiting-room", () => ({ WaitingRoom: () => null }))
vi.mock("@/components/game/campaign-library", () => ({ CampaignLibrary: () => null }))
vi.mock("@/components/auth/account-menu", () => ({ AccountMenu: () => null }))
vi.mock("@/components/legal/terms-reaccept-dialog", () => ({ TermsReacceptDialog: () => null }))
vi.mock("@/components/legal/site-footer", () => ({ SiteFooter: () => null }))
vi.mock("@/components/marketing/lobby-pricing-teaser", () => ({
  LobbyPricingTeaser: () => React.createElement("section", null, "Plans & Packs"),
}))
vi.mock("@/components/character-portrait-preview", () => ({ CharacterPortraitPreview: () => null }))
vi.mock("@/components/art/cached-art-image", () => ({ CachedArtImage: () => null }))
vi.mock("@/lib/growth/funnel-client", () => ({ trackFunnel: vi.fn() }))
vi.mock("@/app/actions/dice-actions", () => ({ performAbilityScoreRolls: vi.fn() }))
vi.mock("next/link", () => ({ default: "a" }))

let root: ReturnType<typeof createRoot>
const act = React.act
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", f.request)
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
  pricingTeaserPlans: [],
}
function button(text: string) {
  const node = Array.from(document.querySelectorAll("button")).find((b) =>
    b.textContent?.includes(text),
  )
  if (!node) throw new Error("Missing button " + text)
  return node
}
function playControl() {
  const node = Array.from(document.querySelectorAll("a, button")).find((b) =>
    b.textContent?.includes("Play Eldoria"),
  )
  if (!node) throw new Error("Missing Play Eldoria")
  return node as HTMLAnchorElement | HTMLButtonElement
}
const click = (text: string) =>
  act(async () => {
    if (text === "Play Eldoria") {
      playControl().click()
      return
    }
    button(text).click()
  })

function expectNoAutomaticTurn() {
  expect(f.turn).not.toHaveBeenCalled()
  expect(f.opening).not.toHaveBeenCalled()
  expect(f.request).not.toHaveBeenCalled()
}

function expectBoard(save = session.story_memory.tideglass, draft?: string) {
  expect(document.querySelector('[aria-label="AI story"]')).not.toBeNull()
  expect(document.querySelector('[aria-label="Choose your next move"]')).toBeNull()
  const props = f.board.mock.calls.at(-1)?.[0]
  expect(props.session.id).toBe(session.id)
  expect(props.session.story_memory.tideglass).toEqual(save)
  expect(props.currentPlayer).toEqual(hero)
  expect(props.allPlayers).toEqual([hero])
  expect(props.harborDraft).toBe(draft)
  expect(button("Quest & map").disabled).toBe(false)
}

it("keeps the signed-out painted cover linked to signup", async () => {
  await act(async () => root.render(React.createElement(GameLobby, { ...lobby, signedIn: false, initialCampaigns: [] })))
  const cover = document.querySelector("header")!
  expect(cover.querySelector("picture source")?.getAttribute("srcset")).toContain(
    "location-harbor-docks-night.webp",
  )
  expect(cover.querySelector("picture img")?.getAttribute("src")).toContain(
    "location-harbor-docks-night-mobile.webp",
  )
  const play = playControl()
  expect(play.tagName).toBe("A")
  expect(play.getAttribute("href")).toBe("/")
  expectNoAutomaticTurn()
})

it("lets a first-time host invite friends from Options without opening a solo save", async () => {
  f.create.mockResolvedValueOnce({ ...session, status: "waiting", max_players: 4 })
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  expect(playControl().getAttribute("aria-disabled")).not.toBe("true")
  expect(document.body.textContent).not.toContain("Host a party")
  await click("Options")
  await click("Join or host a party")
  expect(document.querySelector('[aria-label="Invite code"]')).toBeTruthy()
  const name = document.querySelector<HTMLInputElement>('[aria-label="Party name"]')!
  expect(button("Create & invite friends").disabled).toBe(true)
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(name, "  Harbor friends  ")
    name.dispatchEvent(new Event("input", { bubbles: true }))
  })
  expect(f.create).not.toHaveBeenCalled()
  await click("Create & invite friends")
  expect(f.create).toHaveBeenCalledExactlyOnceWith("Harbor friends", false, false, expect.any(String))
  expect(f.push).toHaveBeenCalledWith("/game/" + session.id)
  expectNoAutomaticTurn()
})

it("starts the selected solo prologue, saves a named preset and reaches its playable opening", async () => {
  f.create.mockResolvedValue(session)
  f.hero.mockRejectedValueOnce(new Error("private fixture detail")).mockResolvedValue(hero)
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  await click("Play Eldoria")
  expect(f.create).toHaveBeenCalledWith(
    "Eldoria",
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
  expect(document.body.textContent).toContain("Create your hero")
  expect(button("The Enchantress").getAttribute("aria-pressed")).toBe("true")
  await click("The Knight")
  await click("Continue")
  expect(document.body.textContent).toContain("Name your hero")
  const field = document.querySelector<HTMLInputElement>("#hero-name-quick")!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Mira Vale")
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
  expect(f.turn).not.toHaveBeenCalled()
  await click("Begin")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain(
    "We couldn't save your hero just yet",
  )
  expect(document.body.textContent).not.toContain("private fixture detail")
  expect(f.turn).not.toHaveBeenCalled()
  await click("Retry save")
  expect(f.hero).toHaveBeenCalledTimes(2)
  expect(f.hero).toHaveBeenCalledWith(
    expect.objectContaining({ character_name: "Mira Vale", session_id: session.id }),
  )
  expectBoard()
  expectNoAutomaticTurn()
  await click("Quest & map")
  expect(document.querySelector("h1")?.textContent).toBe("Harbor Docks")
  expect(document.activeElement).toBe(document.querySelector("h1"))
  expect(button("Cast off with Ysra").textContent).toContain("(+4)")
  expect(button("Trust Orren").textContent).toContain("(+6)")
  expect(f.turn).not.toHaveBeenCalled()
})

it("opens the AI story after naming the suggested hero and keeps the guided choices optional", async () => {
  const seat = { ...hero, character_name: null }
  f.hero.mockResolvedValueOnce(hero)
  await act(async () =>
    root.render(React.createElement(GameRoom, { session, currentPlayer: seat, allPlayers: [seat] })),
  )
  await click("Continue")
  const field = document.querySelector<HTMLInputElement>("#hero-name-quick")!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "Mira Vale")
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("Customize")
  await click("Back")
  expect(document.querySelector<HTMLInputElement>("#hero-name-quick")?.value).toBe("Mira Vale")
  await click("Begin")
  expect(f.hero).toHaveBeenCalledTimes(1)
  expect(f.hero).toHaveBeenCalledWith(
    expect.objectContaining({ character_name: "Mira Vale", session_id: session.id }),
  )
  expectBoard()
  await click("Quest & map")
  expect(document.querySelectorAll('[aria-label="Choose your next move"] button')).toHaveLength(2)
  await click("Return to AI story")
  expectBoard(undefined, "")
  expectNoAutomaticTurn()
})

it("reopens a legacy guided save at its decision and passes free text back as an unsent draft", async () => {
  const tideglass = { ...tideStart(), moves: ["ferry" as const] }
  const prior = { ...session, story_memory: { ...session.story_memory, tideglass } }
  await act(async () =>
    root.render(React.createElement(GameRoom, { session: prior, currentPlayer: hero, allPlayers: [hero] })),
  )
  expect(f.board).not.toHaveBeenCalled()
  expect(document.querySelector("h1")?.textContent).toBe("Tide Observatory")
  expect(button("Offer the Wakeglass").disabled).toBe(false)
  const input = document.querySelector<HTMLInputElement>('[aria-label="Explore Tideglass"]')!
  const draft = "I ask the moon to tell me its oldest secret."
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, draft)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
  expect(document.body.textContent).toContain("Review it before sending")
  await act(async () => input.form!.requestSubmit())
  expectBoard(tideglass, draft)
  await click("Quest & map")
  expect(document.querySelector("h1")?.textContent).toBe("Tide Observatory")
  expectNoAutomaticTurn()
})

it("resumes the AI story after a free turn without resetting the saved quest", async () => {
  const tideglass = { ...tideStart(), moves: ["writ" as const] }
  const lastTurn = {
    capturedAt: "2026-12-14T00:00:00.000Z",
    priorEventId: null,
    memory: { ...session.story_memory, tideglass },
    player: { ...hero, inventoryIds: [] },
  }
  const prior = { ...session, story_memory: { ...session.story_memory, tideglass, lastTurn } }
  await act(async () =>
    root.render(React.createElement(GameRoom, { session: prior, currentPlayer: hero, allPlayers: [hero] })),
  )
  expectBoard(tideglass)
  await click("Quest & map")
  expect(document.querySelector("h1")?.textContent).toBe("Tide Observatory")
  expect(document.body.textContent).toContain("Seal of the Ninth Bell")
  expectNoAutomaticTurn()
})

it("keeps the full hero picker outside the authored solo opening", async () => {
  const seat = { ...hero, character_name: null }
  const direct = { ...session, story_memory: { starterScenarioId: "sunken-court" } }
  await act(async () =>
    root.render(
      React.createElement(GameRoom, { session: direct, currentPlayer: seat, allPlayers: [seat] }),
    ),
  )
  expect(document.querySelectorAll("button[aria-pressed]")).toHaveLength(6)
  expect(document.body.textContent).not.toContain("The last ferry")
  expect(document.body.textContent).not.toContain("See all")
  expect(f.hero).not.toHaveBeenCalled()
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
  await click("Quest & map")
  await click("Cast off")
  expect(button("Return to AI story").disabled).toBe(true)
  expect(button("Trust Orren").disabled).toBe(true)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(12001)
  })
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t confirm")
  expect(document.querySelector("header a")?.textContent).toBe("Exit")
  expect(button("Return to AI story").disabled).toBe(true)
  expect(button("Trust Orren").disabled).toBe(true)
  expect(document.body.textContent).not.toContain("Read saved scenes")
  await click("Journal")
  expect(document.body.textContent).toContain("Your first choice will be recorded here")
  expect(document.body.textContent).not.toContain("You slipped the tide register")
  await click("Story")
  await click("Retry · Cast off")
  expect(f.turn.mock.calls[0]).toEqual(f.turn.mock.calls[1])
  expect(document.querySelector("h1")?.textContent).toBe("Tide Observatory")
  expect(document.body.textContent).toContain("latest saved choice")
  await click("Read saved scenes")
  expect(document.body.textContent).toContain("You slipped the tide register to Ysra")
  expect(f.turn).toHaveBeenCalledTimes(2)
})

it("shows only the winning route when another tab has already saved the first choice", async () => {
  f.turn.mockResolvedValueOnce({ save: { version: 1, moves: ["writ"] }, stale: true })
  await act(async () =>
    root.render(
      React.createElement(GameRoom, { session, currentPlayer: hero, allPlayers: [hero] }),
    ),
  )
  await click("Quest & map")
  await click("Cast off")
  expect(document.body.textContent).toContain("latest saved choice")
  await click("Read saved scenes")
  const log = document.querySelector('[aria-label="Voyage through Llerivalen"]')
  expect(log?.textContent).toContain("You gave Orren the register")
  expect(log?.textContent).toContain("Seal of the Ninth Bell")
  expect(log?.textContent).not.toMatch(/Wakeglass|register to Ysra/)
  await click("Story")
  await click("Return to AI story")
  expectBoard({ version: 1, moves: ["writ"] }, "")
  expect(f.opening).not.toHaveBeenCalled()
  expect(f.request).not.toHaveBeenCalled()
  expect(f.turn).toHaveBeenCalledTimes(1)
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
  await act(async () => {
    for (let i = 0; i < 10 && !document.querySelector('[role="alert"]'); i++) {
      await Promise.resolve()
    }
  })
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t resume")
  expect(document.body.textContent).toContain("Mira Vale")
  expect(document.body.textContent).not.toContain("Tideglass is paused")
  expect(f.turn).not.toHaveBeenCalled()
  expect(button("Resume").disabled).toBe(false)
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
  expect(f.board).not.toHaveBeenCalled()
  expect(document.querySelector("a")?.getAttribute("href")).toBe("/")
  expect(f.turn).not.toHaveBeenCalled()
})

it("keeps the signed-in Harbor return on one cover until the player chooses to begin", async () => {
  f.query.set("scenario", "sunken-court")
  f.create.mockResolvedValueOnce(session)
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(f.create).not.toHaveBeenCalled()
  await click("Play Eldoria")
  expect(f.create).toHaveBeenCalledTimes(1)
  expect(f.push).toHaveBeenCalledWith("/game/" + session.id)
})

it("keeps consent ahead of the signed-in opening", async () => {
  f.query.set("scenario", "sunken-court")
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, legalStatus: "required", initialCampaigns: [] })),
  )
  expect(playControl().getAttribute("aria-disabled")).toBe("true")
  await click("Play Eldoria")
  expect(f.create).not.toHaveBeenCalled()
})

it("retries a failed library on return without assuming there are no saves", async () => {
  f.query.set("scenario", "sunken-court")
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, libraryFailed: true, initialCampaigns: [] })),
  )
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("saved adventures")
  await click("Reload saved adventures")
  expect(f.refresh).toHaveBeenCalledTimes(1)
  expect(f.create).not.toHaveBeenCalled()
})

function savedAdventure() {
  return toCampaignCard({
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
}

it("opens lobby help next to its trigger and returns focus after Got it, including replays", async () => {
  const key = coachStorageKey("lobby")
  localStorage.setItem(key, "1")
  try {
    await act(async () =>
      root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [savedAdventure()] })),
    )
    const options = button("Saved adventures & options")
    expect(options.getAttribute("aria-haspopup")).toBe("dialog")
    expect(options.getAttribute("aria-expanded")).toBe("false")
    await click("Saved adventures & options")
    expect(options.getAttribute("aria-expanded")).toBe("true")
    const trigger = button("How this works")
    expect(document.body.textContent).not.toContain("Start on a choice")
    for (let i = 0; i < 2; i++) {
      trigger.focus()
      await click("How this works")
      const card = trigger.nextElementSibling!
      expect(card.textContent).toContain("Start on a choice")
      expect(card.id).toBe(trigger.getAttribute("aria-controls"))
      expect(trigger.getAttribute("aria-expanded")).toBe("true")
      expect(document.activeElement).toBe(card)
      button("Got it").focus()
      await click("Got it")
      expect(document.activeElement).toBe(trigger)
      expect(trigger.getAttribute("aria-expanded")).toBe("false")
      expect(card.isConnected).toBe(false)
      expect(localStorage.getItem(key)).toBe("1")
    }
    expectNoAutomaticTurn()
  } finally {
    localStorage.removeItem(key)
  }
})

it.each(["", "sunken-court"])("resumes the active saved hero without a recap for scenario %s", async (scenario) => {
  if (scenario) f.query.set("scenario", scenario)
  const card = savedAdventure()
  await act(async () =>
    root.render(
      React.createElement(GameLobby, {
        ...lobby,
        initialCampaigns: [{ ...card, sessionId: "archived", archivedAt: "2026-12-02" }, card],
      }),
    ),
  )
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(f.create).not.toHaveBeenCalled()
  expect(document.querySelector("header a[href='/game/fixture-thread']")?.textContent).toBe("Continue")
  expect(button("New adventure").disabled).toBe(false)
  expect(document.querySelector('[aria-label="Tale name"]')).toBeTruthy()
  expect(document.querySelector("header")?.textContent).toContain("First evening in Eldoria")
  expect(document.querySelector("header")?.textContent).toContain("Harbor Docks")
  expect(document.querySelector("header")?.textContent).toContain("You stand at the Harbor Docks")
})

it("starts a signed-in new adventure with the typed tale name", async () => {
  f.create.mockResolvedValueOnce(session)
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
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [card] })),
  )
  const tale = document.querySelector<HTMLInputElement>('[aria-label="Tale name"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(tale, "  QA-Full-D  ")
    tale.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("New adventure")
  expect(f.create).toHaveBeenCalledExactlyOnceWith(
    "QA-Full-D",
    true,
    false,
    expect.any(String),
    "sunken-court",
    undefined,
    true,
  )
  expect(f.push).toHaveBeenCalledWith("/game/" + session.id)
})

it("explains the free 1-adventure shelf when the server returns that limit", async () => {
  f.create.mockResolvedValueOnce({ ok: false, code: "ADVENTURE_LIMIT", tier: "free" })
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
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [card] })),
  )
  const tale = document.querySelector<HTMLInputElement>('[aria-label="Tale name"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(tale, "Second tale")
    tale.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("New adventure")
  const alert = document.querySelector('[role="alert"]')
  expect(alert?.textContent).toContain("Free play includes 1 saved adventure.")
  expect(alert?.textContent).not.toContain("Couldn’t confirm your new tale")
  expect(alert?.querySelector('a[href="/pricing"]')?.textContent).toContain("See plans")
  expect(f.push).not.toHaveBeenCalled()
})

it("keeps a generic retry when a signed-in create fails with a production digest", async () => {
  f.create.mockRejectedValueOnce(new Error("An error occurred in the Server Components render."))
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
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [card] })),
  )
  const tale = document.querySelector<HTMLInputElement>('[aria-label="Tale name"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(tale, "Second tale")
    tale.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("New adventure")
  const alert = document.querySelector('[role="alert"]')
  expect(alert?.textContent).toContain("Couldn’t confirm your new tale")
  expect(alert?.textContent).not.toContain("Free play includes 1 saved adventure.")
  expect(alert?.querySelector('a[href="/pricing"]')).toBeNull()
  expect(f.push).not.toHaveBeenCalled()
})

it("does not show the free shelf message for a paid adventure-limit result", async () => {
  f.create.mockResolvedValueOnce({ ok: false, code: "ADVENTURE_LIMIT", tier: "basic" })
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
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [card] })),
  )
  const tale = document.querySelector<HTMLInputElement>('[aria-label="Tale name"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(tale, "Second tale")
    tale.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await click("New adventure")
  const alert = document.querySelector('[role="alert"]')
  expect(alert?.textContent).toContain("Couldn’t confirm your new tale")
  expect(alert?.textContent).not.toContain("Free play includes 1 saved adventure.")
  expect(f.push).not.toHaveBeenCalled()
})

it("keeps creation failures recoverable without exposing internal messages", async () => {
  f.create.mockRejectedValueOnce(new Error("Synthetic backend error"))
  await act(async () =>
    root.render(React.createElement(GameLobby, { ...lobby, initialCampaigns: [] })),
  )
  await click("Play Eldoria")
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t confirm your new tale")
  expect(document.body.textContent).not.toContain("Synthetic backend error")
  expect(playControl().getAttribute("aria-disabled")).not.toBe("true")
  expect(f.push).not.toHaveBeenCalled()
})
