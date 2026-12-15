// @vitest-environment jsdom
import * as React from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { GameHeader } from "@/components/game/game-header"
import { devThreadFixturePlayer } from "@/lib/game/dev-thread-fixture"

vi.mock("@/components/hud/settings-panel", () => ({ GameSettingsPanel: () => null }))
vi.mock("@/components/game/hero-portrait", () => ({ HeroPortrait: () => null }))

it("offers one mobile menu when the saved court can handle the first tap", async () => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const onOpenMobileDrawer = vi.fn()
  const container = document.body.appendChild(document.createElement("div"))
  const header = React.createElement(GameHeader, {
    currentPlayer: devThreadFixturePlayer(),
    sessionName: "The Sunken Court",
    hpPercent: 100,
    isExiting: false,
    mobileDrawerOpen: false,
    leftSidebarOpen: true,
    onOpenMobileDrawer,
    onOpenSidebar: vi.fn(),
    onSaveAndExit: vi.fn(),
  })
  let root: Root | undefined
  try {
    container.innerHTML = renderToString(header)
    const menu = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!
    expect(menu.disabled).toBe(true)
    expect(menu.getAttribute("aria-expanded")).toBe("false")
    menu.click()
    expect(onOpenMobileDrawer).not.toHaveBeenCalled()
    await React.act(async () => {
      root = hydrateRoot(container, header)
    })
    expect(menu.disabled).toBe(false)
    menu.click()
    expect(onOpenMobileDrawer).toHaveBeenCalledTimes(1)
  } finally {
    await React.act(async () => root?.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})
