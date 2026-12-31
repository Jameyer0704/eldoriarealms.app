// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MapDrawer } from "@/components/explore/map/map-drawer"
import { buildMapDrawerModel } from "@/lib/game/explore/map-drawer-model"

const model = buildMapDrawerModel(
  {
    questProgress: [
      {
        questId: "q_harbor_names_that_fade",
        status: "active",
        currentStepIds: ["trace_buyer"],
        doneStepIds: ["archive_search"],
        branchChoices: {},
        updatedTurn: 4,
      },
    ],
  },
  "loc_harbor_docks",
)

describe("MapDrawer", () => {
  let root: ReturnType<typeof createRoot>
  let host: HTMLDivElement

  beforeEach(() => {
    vi.stubGlobal("React", React)
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    host = document.body.appendChild(document.createElement("div"))
    root = createRoot(host)
  })

  afterEach(async () => {
    await React.act(async () => root.unmount())
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  it("renders one legend, a Rivervale lock, and the current quest pin", async () => {
    await React.act(async () => {
      root.render(
        React.createElement(MapDrawer, {
          locations: model.locations,
          currentLocationId: model.currentLocationId,
          locks: model.locks,
          questMarkers: model.questMarkers,
          narration: "Rain has not reached the manor yet.",
          onTravel: vi.fn(),
        }),
      )
    })

    expect(document.querySelectorAll('[aria-label="Map legend"]')).toHaveLength(1)
    expect(document.querySelector('[data-map-place="loc_lantern_bridge"]')?.textContent).toContain(
      "Rivervale",
    )
    expect(document.querySelector('[data-testid="map-lock-badge"]')).toBeTruthy()
    expect(
      document.querySelector('[data-map-place="loc_maren_manor"]')?.getAttribute("data-quest-step"),
    ).toBe("trace_buyer")
    expect(document.querySelector('[data-map-place="loc_salt_archive"]')?.getAttribute("data-quest-step")).toBeNull()
  })

  it("shows the lock reason immediately and never calls onTravel", async () => {
    const onTravel = vi.fn()
    await React.act(async () => {
      root.render(
        React.createElement(MapDrawer, {
          locations: model.locations,
          currentLocationId: model.currentLocationId,
          locks: model.locks,
          questMarkers: model.questMarkers,
          narration: "The ferry list is still wet.",
          onTravel,
        }),
      )
    })

    const rivervale = document.querySelector<HTMLButtonElement>('[data-map-place="loc_lantern_bridge"]')
    await React.act(async () => {
      rivervale?.click()
    })

    expect(onTravel).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="map-travel-status"]')?.textContent).toMatch(
      /Rivervale opens after you finish Chapter 2/,
    )
    expect(document.querySelector('[data-testid="map-drawer"]')?.getAttribute("data-travel-phase")).toBe(
      "idle",
    )
  })

  it("travels in one tap, then confirms, and retries a failure without dropping narration", async () => {
    let rejectFirst: ((error: Error) => void) | undefined
    const onTravel = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject
          }),
      )
      .mockImplementationOnce(async () => ({
        ok: true,
        narration: "The observatory stair opens onto the dusk wind.",
        locationId: "loc_tide_observatory",
      }))

    await React.act(async () => {
      root.render(
        React.createElement(MapDrawer, {
          locations: model.locations,
          currentLocationId: model.currentLocationId,
          locks: model.locks,
          questMarkers: model.questMarkers,
          narration: "Orren is still waiting under the dome.",
          onTravel,
        }),
      )
    })

    const observatory = document.querySelector<HTMLButtonElement>(
      '[data-map-place="loc_tide_observatory"]',
    )
    await React.act(async () => {
      observatory?.click()
    })

    expect(document.querySelector('[data-testid="map-drawer"]')?.getAttribute("data-travel-phase")).toBe(
      "optimistic",
    )
    expect(document.querySelector('[data-testid="map-travel-status"]')?.textContent).toMatch(
      /Setting out for Tide Observatory/,
    )

    await React.act(async () => {
      rejectFirst?.(new Error("TURN_UNCONFIRMED"))
      await Promise.resolve()
    })

    expect(onTravel).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[data-testid="map-travel-status"]')?.textContent).not.toMatch(
      /Turn unconfirmed/,
    )
    expect(document.querySelector('[data-testid="map-kept-narration"]')?.textContent).toContain(
      "Orren is still waiting under the dome.",
    )
    expect(document.querySelector('[data-testid="map-travel-retry"]')).toBeTruthy()

    await React.act(async () => {
      document.querySelector<HTMLButtonElement>('[data-testid="map-travel-retry"]')?.click()
    })
    await React.act(async () => {
      await Promise.resolve()
    })

    expect(onTravel).toHaveBeenCalledTimes(2)
    expect(document.querySelector('[data-testid="map-drawer"]')?.getAttribute("data-travel-phase")).toBe(
      "confirmed",
    )
    expect(document.querySelector('[data-testid="map-travel-status"]')?.textContent).toMatch(
      /Arrived at Tide Observatory/,
    )
    expect(document.querySelector('[data-testid="map-kept-narration"]')?.textContent).toContain(
      "observatory stair",
    )
  })

  it("keeps the arrival line after the host moves the player", async () => {
    const onTravel = vi.fn(async (_locationId: string) => ({
      ok: true as const,
      narration: "Salt Market opens under the awnings.",
      locationId: "loc_salt_market",
    }))

    function Host() {
      const [here, setHere] = React.useState<string>(model.currentLocationId)
      return React.createElement(MapDrawer, {
        locations: model.locations,
        currentLocationId: here,
        locks: model.locks,
        questMarkers: model.questMarkers,
        narration: "The quay is quiet.",
        onTravel: async (locationId: string) => {
          const result = await onTravel(locationId)
          setHere(locationId)
          return result
        },
      })
    }

    await React.act(async () => {
      root.render(React.createElement(Host))
    })
    await React.act(async () => {
      document.querySelector<HTMLButtonElement>('[data-map-place="loc_salt_market"]')?.click()
    })
    await React.act(async () => {
      await Promise.resolve()
    })

    expect(document.querySelector('[data-testid="map-travel-status"]')?.textContent).toBe(
      "Arrived at Salt Market.",
    )
    expect(document.querySelector('[aria-current="true"]')?.getAttribute("data-map-place")).toBe(
      "loc_salt_market",
    )
  })
})
