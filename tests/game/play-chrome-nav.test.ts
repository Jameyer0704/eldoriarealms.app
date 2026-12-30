// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"
import {
  fallbackOpenMap,
  fallbackOpenQuests,
  openPlayChromeNav,
  registerPlayChromeMobileNav,
} from "@/lib/game/play-chrome-nav"

describe("play-chrome-nav", () => {
  beforeEach(() => {
    registerPlayChromeMobileNav(null)
  })

  afterEach(() => {
    registerPlayChromeMobileNav(null)
    vi.restoreAllMocks()
  })

  it("routes mobile map and quests through the dock handler", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }))
    const handler = vi.fn()
    registerPlayChromeMobileNav(handler)
    openPlayChromeNav("map")
    expect(handler).toHaveBeenCalledWith("map")
    openPlayChromeNav("quests")
    expect(handler).toHaveBeenCalledWith("quests")
  })

  it("clicks the world map control when the composer kit is collapsed", async () => {
    const tray = document.createElement("div")
    tray.id = "move-options"
    tray.hidden = true
    document.body.append(tray)

    const toggle = document.createElement("button")
    toggle.setAttribute("aria-controls", "move-options")
    let toggled = false
    toggle.addEventListener("click", () => {
      toggled = true
      tray.hidden = false
    })

    const map = document.createElement("button")
    map.textContent = "World map"
    let mapClicked = false
    map.addEventListener("click", () => {
      mapClicked = true
    })

    document.body.append(toggle, map)

    fallbackOpenMap()
    await new Promise((r) => window.setTimeout(r, 10))
    expect(toggled).toBe(true)
    expect(mapClicked).toBe(true)
  })

  it("scrolls quests after opening the mobile dock tab", async () => {
    const target = document.createElement("div")
    target.id = "journal-quests"
    const scrollSpy = vi.fn()
    target.scrollIntoView = scrollSpy
    document.body.append(target)

    const dock = document.createElement("nav")
    dock.dataset.testid = "play-bottom-dock"
    const quests = document.createElement("button")
    quests.textContent = "Journal"
    let journalClicked = false
    quests.addEventListener("click", () => {
      journalClicked = true
    })
    dock.append(quests)
    document.body.append(dock)

    fallbackOpenQuests()
    await new Promise((r) => window.setTimeout(r, 250))
    expect(journalClicked).toBe(true)
    expect(scrollSpy).toHaveBeenCalled()
  })
})