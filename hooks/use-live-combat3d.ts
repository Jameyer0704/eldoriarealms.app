"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type {
  CombatActionRequest,
  CombatEncounter,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import { buildCombatSceneState, pruneFloats } from "@/lib/world3d/combat3d"
import { idleAnims } from "@/lib/world3d/combat3d/anim"
import { presentEncounterDelta, sessionFromEncounter } from "@/lib/world3d/combat3d/live"
import type { CombatSceneState, CombatSession } from "@/lib/world3d/combat3d"

export function useLiveCombat3d(input: {
  encounter: CombatEncounter | null
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  onAction: (action: CombatActionRequest) => void
}): {
  state: CombatSceneState | null
  selectUnit: (id: string) => void
} {
  const [session, setSession] = useState<CombatSession | null>(null)
  const sessionRef = useRef<CombatSession | null>(null)
  const lastRevision = useRef<string | null>(null)

  const commit = (next: CombatSession | null) => {
    sessionRef.current = next
    setSession(next)
  }

  useEffect(() => {
    if (!input.encounter) {
      lastRevision.current = null
      commit(null)
      return
    }
    const key = `${input.encounter.id}:${input.encounter.revision}:${input.encounter.status}`
    const current = sessionRef.current
    if (!current || current.encounter.id !== input.encounter.id) {
      lastRevision.current = key
      commit(
        sessionFromEncounter({
          encounter: input.encounter,
          player: input.player,
          inventory: input.inventory,
          spells: input.spells,
        }),
      )
      return
    }
    if (lastRevision.current === key) return
    lastRevision.current = key
    const next = presentEncounterDelta(current, input.encounter, input.player, input.inventory)
    commit(next)
    const timer = window.setTimeout(() => {
      const live = sessionRef.current
      if (!live) return
      commit({ ...live, anims: idleAnims(live.encounter), presenting: false, critFlash: false })
    }, 720)
    return () => window.clearTimeout(timer)
  }, [input.encounter, input.inventory, input.player, input.spells])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = sessionRef.current
      if (!current?.floats.length) return
      commit({ ...current, floats: pruneFloats(current.floats), critFlash: false })
    }, 200)
    return () => window.clearInterval(timer)
  }, [])

  const state = useMemo(() => (session ? buildCombatSceneState(session) : null), [session])

  return {
    state,
    selectUnit: (id: string) => {
      const current = sessionRef.current
      if (!current || current.encounter.status !== "active") return
      const fighter = current.encounter.fighters.find((row) => row.id === id)
      if (!fighter || fighter.team !== "enemy" || fighter.hp <= 0) return
      commit({ ...current, selectedTargetId: id, targeting: "attack" })
      input.onAction({ kind: "attack", targetId: id })
    },
  }
}
