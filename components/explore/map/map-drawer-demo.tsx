"use client"

import { useMemo, useState } from "react"
import { MapDrawer } from "@/components/explore/map/map-drawer"
import styles from "@/components/explore/map/map-drawer-demo.module.css"
import { buildMapDrawerModel } from "@/lib/game/explore/map-drawer-model"
import type { MapTravelResult } from "@/lib/game/explore/map-drawer-types"

const OPENING =
  "Salt wind combs the quay. Twelve names wait on the ferry list, and the lanterns have not yet decided who they belong to."

type Scenario = "harbor" | "manor" | "rivervale"

function memoryFor(scenario: Scenario, currentLocationId: string) {
  if (scenario === "rivervale") {
    return {
      questFlags: { chapter_2_complete: true },
      questProgress: [
        {
          questId: "ql_slice_rivervale_lantern",
          status: "active",
          currentStepIds: ["meet_kael"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 8,
        },
      ],
      world: { currentLocationId },
    }
  }
  if (scenario === "manor") {
    return {
      questFlags: {},
      questProgress: [
        {
          questId: "q_harbor_names_that_fade",
          status: "active",
          currentStepIds: ["trace_buyer"],
          doneStepIds: ["sign_list", "trust_register", "cross_ysra", "archive_search"],
          branchChoices: {},
          updatedTurn: 6,
        },
      ],
      world: { currentLocationId },
    }
  }
  return {
    questFlags: {},
    questProgress: [
      {
        questId: "q_harbor_names_that_fade",
        status: "active",
        currentStepIds: ["sign_list"],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: 1,
      },
    ],
    world: { currentLocationId },
  }
}

export function MapDrawerDemo() {
  const [scenario, setScenario] = useState<Scenario>("harbor")
  const [currentLocationId, setCurrentLocationId] = useState("loc_harbor_docks")
  const [narration, setNarration] = useState(OPENING)
  const [failNext, setFailNext] = useState(false)
  const [turnsSent, setTurnsSent] = useState(0)

  const model = useMemo(
    () => buildMapDrawerModel(memoryFor(scenario, currentLocationId), currentLocationId),
    [scenario, currentLocationId],
  )

  async function onTravel(locationId: string): Promise<MapTravelResult> {
    setTurnsSent((count) => count + 1)
    await new Promise((resolve) => setTimeout(resolve, 280))
    if (failNext) {
      setFailNext(false)
      throw new Error("TURN_UNCONFIRMED")
    }
    const place = model.locations.find((row) => row.id === locationId)?.name ?? locationId
    const next = `The road opens, and ${place} takes you in. The last lantern is still warm.`
    setCurrentLocationId(locationId)
    setNarration(next)
    return { ok: true, narration: next, locationId }
  }

  return (
    <main className={styles.page}>
      <div className={styles.toolbar}>
        <p className={styles.kicker}>Map drawer demo</p>
        <div className={styles.actions}>
          <button type="button" onClick={() => { setScenario("harbor"); setCurrentLocationId("loc_harbor_docks"); setNarration(OPENING) }}>
            Harbor evening
          </button>
          <button type="button" onClick={() => { setScenario("manor"); setCurrentLocationId("loc_salt_archive"); setNarration("The receipt names a quiet buyer, and the rain has already started toward Maren Manor.") }}>
            Quest: trace buyer
          </button>
          <button type="button" onClick={() => { setScenario("rivervale"); setCurrentLocationId("loc_lantern_bridge"); setNarration("Lanterns burn on the bridge even at noon.") }}>
            Rivervale open
          </button>
          <button type="button" data-testid="map-demo-fail-next" onClick={() => setFailNext(true)}>
            Fail the next road
          </button>
        </div>
        <p className={styles.meta} data-testid="map-demo-turns">
          Turns sent: {turnsSent}
        </p>
      </div>
      <div className={styles.stage}>
        <MapDrawer
          key={scenario}
          locations={model.locations}
          currentLocationId={model.currentLocationId}
          locks={model.locks}
          questMarkers={model.questMarkers}
          narration={narration}
          onTravel={onTravel}
        />
      </div>
    </main>
  )
}
