// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CombatHotbar } from "@/components/hud/combat-hotbar"
import { HpOrb } from "@/components/hud/hp-orb"
import { LocationPlaque } from "@/components/hud/location-plaque"
import { PartyRail } from "@/components/hud/party-rail"
import { PortraitBusts } from "@/components/hud/portrait-busts"

const { act, createElement } = React

let root: ReturnType<typeof createRoot>
let host: HTMLDivElement

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe("cinematic HUD", () => {
  it("renders the location plaque with place and subtitle", async () => {
    await act(async () =>
      root.render(
        createElement(LocationPlaque, {
          place: "Harbor Docks",
          subtitle: "Dusk · Low Tide · Chapter I",
        }),
      ),
    )
    const plaque = host.querySelector("[data-testid='location-plaque']")
    expect(plaque).toBeTruthy()
    expect(plaque?.textContent).toContain("Harbor Docks")
    expect(plaque?.textContent).toContain("Dusk")
  })

  it("renders the party rail with HP bars", async () => {
    await act(async () =>
      root.render(
        createElement(PartyRail, {
          members: [
            {
              id: "aria",
              name: "Aria · Rogue",
              portraitSrc: "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
              hp: 24,
              maxHp: 24,
              level: 3,
              leader: true,
            },
          ],
        }),
      ),
    )
    const rail = host.querySelector("[data-testid='party-rail']")
    expect(rail).toBeTruthy()
    expect(rail?.textContent).toContain("Aria")
    expect(rail?.textContent).toMatch(/24\s*\/\s*24/)
    expect(host.querySelector("[data-testid='party-hp-bar']")).toBeTruthy()
  })

  it("renders breathing speaker and player portrait busts", async () => {
    await act(async () =>
      root.render(
        createElement(PortraitBusts, {
          speaker: {
            name: "Nerissa Solis",
            portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp",
          },
          player: {
            name: "Aria · You",
            portraitSrc: "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
          },
        }),
      ),
    )
    expect(host.querySelector("[data-testid='portrait-busts']")).toBeTruthy()
    expect(host.textContent).toContain("Nerissa Solis")
    expect(host.textContent).toContain("Aria")
    expect(host.querySelectorAll("img").length).toBeGreaterThanOrEqual(2)
  })

  it("renders the crimson HP orb with current hit points", async () => {
    await act(async () => root.render(createElement(HpOrb, { hp: 24, maxHp: 24 })))
    const orb = host.querySelector("[data-testid='hp-orb']")
    expect(orb).toBeTruthy()
    expect(orb?.textContent).toMatch(/24/)
  })

  it("renders a gold SVG hotbar of combat actions", async () => {
    const onSelect = vi.fn()
    await act(async () =>
      root.render(
        createElement(CombatHotbar, {
          actions: [
            { id: "attack", label: "Attack", hint: "Weapon strike" },
            { id: "spell", label: "Spell", hint: "Uses slots" },
          ],
          onSelect,
        }),
      ),
    )
    const hotbar = host.querySelector("[data-testid='combat-hotbar']")
    expect(hotbar).toBeTruthy()
    expect(hotbar?.querySelector("svg")).toBeTruthy()
    const attack = [...host.querySelectorAll("button")].find((node) =>
      node.textContent?.includes("Attack"),
    )
    await act(async () => attack?.click())
    expect(onSelect).toHaveBeenCalledWith("attack")
  })
})
