"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { cryptoRng } from "@/lib/game/combat/rng"
import type { CombatActionRequest } from "@/lib/game/combat/types"
import {
  actSceneCombat,
  applyBeatToSession,
  buildCombatSceneState,
  closeForMelee,
  combatPath,
  endSceneTurn,
  hoverScene,
  chebyshev,
  idleAnims,
  livingEnemyAt,
  movePlayer,
  occupiedKeys,
  pruneFloats,
  selectSceneTarget,
  setSceneTargeting,
  spellProfile,
  startSceneCombat,
  DEMO_PLAYER_CELL,
  DEMO_THUGS,
} from "@/lib/world3d/combat3d"
import type { CombatBeat, CombatSession, GridCell } from "@/lib/world3d/combat3d"

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function beatDelay(beat: CombatBeat, reduced: boolean): number {
  if (reduced) return 40
  switch (beat.kind) {
    case "intent":
      return 780
    case "move":
      return 560
    case "attack":
    case "cast":
      return 420
    case "hit":
    case "miss":
    case "heal":
      return 520
    case "banner":
      return 460
    case "victory":
    case "defeat":
    case "fled":
      return 760
    default:
      return 280
  }
}

function livingIds(session: CombatSession): Set<string> {
  return new Set(session.encounter.fighters.filter((fighter) => fighter.hp > 0).map((fighter) => fighter.id))
}

export function useCombat3dDemo(reducedMotion = false) {
  const [session, setSession] = useState<CombatSession | null>(null)
  const sessionRef = useRef<CombatSession | null>(null)
  const playing = useRef(false)

  const commit = useCallback((next: CombatSession | null) => {
    sessionRef.current = next
    setSession(next)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = sessionRef.current
      if (!current?.floats.length) return
      commit({ ...current, floats: pruneFloats(current.floats), critFlash: false })
    }, 200)
    return () => window.clearInterval(timer)
  }, [commit])

  const play = useCallback(
    async (resolved: CombatSession, beats: CombatBeat[]) => {
      playing.current = true
      let display = sessionRef.current ?? resolved
      display = { ...display, presenting: true }
      commit(display)
      for (const beat of beats) {
        display = applyBeatToSession({ ...display, presenting: true }, beat)
        commit(display)
        await wait(beatDelay(beat, reducedMotion))
      }
      commit({
        ...resolved,
        presenting: false,
        floats: display.floats,
        banner: resolved.banner,
        anims: idleAnims(resolved.encounter),
      })
      playing.current = false
    },
    [commit, reducedMotion],
  )

  const animatePath = useCallback(
    async (from: CombatSession, dest: GridCell, settled: CombatSession) => {
      const hero = from.encounter.fighters.find((fighter) => fighter.team === "player")
      if (!hero) {
        commit(settled)
        return
      }
      const occupied = occupiedKeys(from.cells, hero.id, livingIds(from))
      const path = combatPath(from.grid, from.cells[hero.id]!, dest, occupied, from.moveLeft)
      if (reducedMotion || path.length < 2) {
        commit({ ...settled, presenting: false, anims: { ...settled.anims, [hero.id]: "idle" } })
        return
      }
      playing.current = true
      let display: CombatSession = { ...from, presenting: true, anims: { ...from.anims, [hero.id]: "walk" } }
      commit(display)
      for (const cell of path.slice(1)) {
        display = {
          ...display,
          cells: { ...display.cells, [hero.id]: cell },
          presenting: true,
        }
        commit(display)
        await wait(110)
      }
      commit({ ...settled, presenting: false, anims: { ...settled.anims, [hero.id]: "idle" } })
      playing.current = false
    },
    [commit, reducedMotion],
  )

  const start = useCallback(() => {
    const started = startSceneCombat({
      seed: `combat3d-${Date.now()}`,
      rng: cryptoRng(),
    })
    const spawnCells = {
      [started.session.player.id]: DEMO_PLAYER_CELL,
      [DEMO_THUGS[0]!.template.id]: DEMO_THUGS[0]!.cell,
      [DEMO_THUGS[1]!.template.id]: DEMO_THUGS[1]!.cell,
    }
    commit({
      ...started.session,
      cells: spawnCells,
      presenting: true,
      notice: "Steel rings on the courtyard stones.",
    })
    void play(started.session, started.beats)
  }, [commit, play])

  const onHoverCell = useCallback(
    (cell: GridCell | null) => {
      const current = sessionRef.current
      if (!current || current.presenting) return
      const enemy = cell
        ? livingEnemyAt(current.encounter.fighters, current.cells, cell) ??
          (current.targeting === "spell" || current.targeting === "attack" || current.pendingSpellId
            ? current.encounter.fighters.find((fighter) => {
                if (fighter.team !== "enemy" || fighter.hp <= 0) return false
                const at = current.cells[fighter.id]
                return Boolean(at && chebyshev(at, cell) <= 1)
              })
            : undefined)
        : undefined
      const hoverCell = enemy ? current.cells[enemy.id] ?? cell : cell
      commit(hoverScene(current, hoverCell, enemy?.id ?? null))
    },
    [commit],
  )

  const onHoverUnit = useCallback(
    (id: string | null) => {
      const current = sessionRef.current
      if (!current || current.presenting) return
      if (!id) {
        commit(hoverScene(current, current.hoveredCell, null))
        return
      }
      const unit = current.encounter.fighters.find((fighter) => fighter.id === id)
      if (!unit || unit.team !== "enemy" || unit.hp <= 0) {
        commit(hoverScene(current, current.hoveredCell, null))
        return
      }
      const cell = current.cells[id] ?? current.hoveredCell
      commit(hoverScene(current, cell, id))
    },
    [commit],
  )

  const strike = useCallback(
    async (targetId: string) => {
      const current = sessionRef.current
      if (!current || current.presenting || playing.current) return
      const closed = closeForMelee(selectSceneTarget(current, targetId), targetId)
      const heroId = current.player.id
      const dest = closed.cells[heroId]
      if (dest && (dest.row !== current.cells[heroId]?.row || dest.col !== current.cells[heroId]?.col)) {
        await animatePath(current, dest, closed)
      } else {
        commit(closed)
      }
      const latest = sessionRef.current
      if (!latest) return
      const result = actSceneCombat(latest, { kind: "attack", targetId }, cryptoRng())
      if (!result.beats.length) {
        commit(result.session)
        return
      }
      commit({
        ...latest,
        notice: result.session.notice,
        targeting: "move",
        pendingSpellId: null,
        presenting: true,
      })
      void play(result.session, result.beats)
    },
    [animatePath, commit, play],
  )

  const onSelectUnit = useCallback(
    (id: string) => {
      const current = sessionRef.current
      if (!current || current.presenting) return
      const unit = current.encounter.fighters.find((fighter) => fighter.id === id)
      if (!unit || unit.team !== "enemy" || unit.hp <= 0) return
      const next = selectSceneTarget(current, id)
      if (current.pendingSpellId) {
        const result = actSceneCombat(next, { kind: "spell", spellId: current.pendingSpellId, targetId: id }, cryptoRng())
        if (!result.beats.length) {
          commit(result.session)
          return
        }
        commit({
          ...next,
          notice: result.session.notice,
          targeting: "move",
          pendingSpellId: null,
          presenting: true,
        })
        void play(result.session, result.beats)
        return
      }
      if (current.targeting === "attack") {
        void strike(id)
        return
      }
      commit({ ...next, notice: `${unit.name} selected. Attack, or click again to strike.` })
    },
    [commit, play, strike],
  )

  const onClickCell = useCallback(
    (cell: GridCell) => {
      const current = sessionRef.current
      if (!current || current.presenting || playing.current) return
      const enemy =
        livingEnemyAt(current.encounter.fighters, current.cells, cell) ??
        ((current.pendingSpellId || current.targeting === "attack" || current.targeting === "spell")
          ? current.encounter.fighters.find((fighter) => {
              if (fighter.team !== "enemy" || fighter.hp <= 0) return false
              const at = current.cells[fighter.id]
              return Boolean(at && chebyshev(at, cell) <= 1)
            })
          : undefined)
      if (enemy) {
        if (current.pendingSpellId || current.targeting === "attack") {
          onSelectUnit(enemy.id)
          return
        }
        if (current.selectedTargetId === enemy.id) {
          void strike(enemy.id)
          return
        }
        onSelectUnit(enemy.id)
        return
      }
      const next = movePlayer(current, cell)
      const heroId = current.player.id
      const dest = next.cells[heroId]
      if (!dest || (dest.row === current.cells[heroId]?.row && dest.col === current.cells[heroId]?.col)) {
        commit(next)
        return
      }
      void animatePath(current, dest, next)
    },
    [animatePath, commit, onSelectUnit, strike],
  )

  const onAction = useCallback(
    (action: CombatActionRequest) => {
      const current = sessionRef.current
      if (!current || current.presenting || playing.current) return
      if (action.kind === "spell") {
        const profile = spellProfile(action.spellId)
        if (profile.targeting !== "self") {
          commit({
            ...setSceneTargeting(current, "spell", action.spellId),
            notice: "Choose a target for the spell.",
          })
          return
        }
      }
      if (action.kind === "attack") {
        const targetId = current.selectedTargetId ?? action.targetId
        if (targetId) {
          void strike(targetId)
          return
        }
        commit({
          ...setSceneTargeting(current, "attack"),
          notice: "Choose a target for the attack.",
        })
        return
      }
      const latest = sessionRef.current ?? current
      const result = actSceneCombat(latest, action, cryptoRng())
      if (!result.beats.length) {
        commit(result.session)
        return
      }
      commit({
        ...latest,
        notice: result.session.notice,
        targeting: "move",
        pendingSpellId: null,
        presenting: true,
      })
      void play(result.session, result.beats)
    },
    [commit, play, strike],
  )

  const onEndTurn = useCallback(() => {
    const current = sessionRef.current
    if (!current || current.presenting || playing.current) return
    const result = endSceneTurn(current, cryptoRng())
    if (!result.beats.length) {
      commit(result.session)
      return
    }
    commit({
      ...current,
      notice: result.session.notice,
      targeting: "move",
      pendingSpellId: null,
      presenting: true,
    })
    void play(result.session, result.beats)
  }, [commit, play])

  const reset = useCallback(() => commit(null), [commit])

  const state = useMemo(() => (session ? buildCombatSceneState(session) : null), [session])

  return {
    session,
    state,
    start,
    reset,
    onHoverCell,
    onHoverUnit,
    onClickCell,
    onSelectUnit,
    onAction,
    onEndTurn,
  }
}
