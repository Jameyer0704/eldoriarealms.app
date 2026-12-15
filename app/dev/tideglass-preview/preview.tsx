"use client"

import { useState, useEffect } from "react"
import { Tideglass, TideJournal } from "@/components/game/tideglass"
import { isTideComplete, moveTide, readTide, tideStart, type TideSave } from "@/lib/game/tideglass"

// Synthetic saves for local Playwright runs. This page never invokes game actions.
const key = "dev-tideglass-fixture"
export function TidePreview() {
  const [initial, setInitial] = useState<TideSave>()
  useEffect(() => {
    setInitial(readTide(JSON.parse(sessionStorage.getItem(key) ?? "null")) ?? tideStart())
  }, [])
  if (!initial) return null
  if (isTideComplete(initial)) return <TideJournal save={initial} />
  return (
    <Tideglass
      initial={initial}
      hero="Mira Vale"
      onChoose={async (step, action) => {
        const current = readTide(JSON.parse(sessionStorage.getItem(key) ?? "null")) ?? tideStart()
        if (current.moves.length !== step) return { save: current, stale: true }
        const save = moveTide(current, action, () => 8)
        if (!save) throw new Error("Invalid fixture choice")
        sessionStorage.setItem(key, JSON.stringify(save))
        return { save, stale: false }
      }}
      onCourt={() => window.location.reload()}
    />
  )
}
