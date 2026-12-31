import { describe, expect, it } from "vitest"
import { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
import { sequenceRng } from "@/lib/game/combat/rng"
import {
  COURTYARD_GRID,
  DEMO_BAG,
  DEMO_PLAYER,
  DEMO_SPELLS,
  actSceneCombat,
  buildCombatSceneState,
  cellToWorld,
  closeForMelee,
  combatPath,
  desiredCombatCamera,
  endSceneTurn,
  idleAnims,
  inMeleeRange,
  movePlayer,
  previewHitChance,
  reachableCells,
  spellProfile,
  startSceneCombat,
  worldToCell,
} from "@/lib/world3d/combat3d"

describe("combat3d grid", () => {
  it("round-trips cell and world coordinates", () => {
    const cell = { row: 4, col: 7 }
    const [x, , z] = cellToWorld(COURTYARD_GRID, cell)
    expect(worldToCell(COURTYARD_GRID, x, z)).toEqual(cell)
  })

  it("keeps blocked pillars out of the reachable set", () => {
    const from = { row: 9, col: 6 }
    const reach = reachableCells(COURTYARD_GRID, from, 6)
    expect(reach.has("5,6")).toBe(false)
    expect(reach.has("9,6")).toBe(true)
  })

  it("returns a path that stays on walkable cells", () => {
    const path = combatPath(COURTYARD_GRID, { row: 9, col: 6 }, { row: 8, col: 6 })
    expect(path.length).toBeGreaterThan(1)
    expect(path.at(-1)).toEqual({ row: 8, col: 6 })
  })
})

describe("combat3d targeting preview", () => {
  it("counts natural 1 as a miss and natural 20 as a hit", () => {
    expect(previewHitChance(0, 30)).toBeCloseTo(0.05)
    expect(previewHitChance(20, 10)).toBeCloseTo(0.95)
  })

  it("gives Fire Bolt an AoE template and Cure Wounds a self profile", () => {
    expect(spellProfile("fire_bolt").aoeRadius).toBe(1)
    expect(spellProfile(DEMO_SPELLS[2]!).targeting).toBe("self")
  })
})

describe("combat3d camera cues", () => {
  it("frames the active unit for E1 to consume", () => {
    const started = startSceneCombat({ seed: "cam", rng: sequenceRng([18, 4, 3]) })
    const cue = desiredCombatCamera({
      shot: "active-unit",
      grid: started.session.grid,
      cells: started.session.cells,
      encounter: started.session.encounter,
      actorId: started.session.player.id,
    })
    expect(cue.followIds).toContain(started.session.player.id)
    expect(cue.distance).toBeGreaterThan(0)
    expect(cue.lookAt).toHaveLength(3)
  })
})

describe("combat3d authoritative loop", () => {
  it("starts a registered fight with two dock thugs", () => {
    const { session } = startSceneCombat({ seed: "two-thugs", rng: sequenceRng([19, 5, 4]) })
    const enemies = session.encounter.fighters.filter((fighter) => fighter.team === "enemy")
    expect(enemies).toHaveLength(2)
    expect(session.encounter.registered).toBe(true)
    expect(session.memory.combat).toBeTruthy()
    expect(session.encounter.fighters.every((fighter) => fighter.hp === fighter.maxHp || fighter.team === "player")).toBe(
      true,
    )
  })

  it("refuses a melee attack that is out of range without changing HP", () => {
    const { session } = startSceneCombat({ seed: "range", rng: sequenceRng([20, 2, 1]) })
    const before = session.encounter.fighters.map((fighter) => fighter.hp)
    const result = actSceneCombat(session, { kind: "attack", targetId: "dock-thug-1" }, sequenceRng([18, 6]))
    expect(result.beats).toHaveLength(0)
    expect(result.session.notice).toMatch(/closer|range|turn/i)
    expect(result.session.encounter.fighters.map((fighter) => fighter.hp)).toEqual(before)
  })

  it("applies attack damage only through applyAuthoritativeCombat", () => {
    const { session } = startSceneCombat({ seed: "hit", rng: sequenceRng([20, 3, 2]) })
    const hero = session.encounter.fighters.find((fighter) => fighter.team === "player")!
    const thug = session.encounter.fighters.find((fighter) => fighter.id === "dock-thug-1")!
    const adjacent = {
      ...session,
      encounter: { ...session.encounter, order: [hero.id, thug.id, "dock-thug-2"], turnIndex: 0 },
      cells: {
        ...session.cells,
        [hero.id]: { row: 4, col: 4 },
        [thug.id]: { row: 3, col: 4 },
      },
      selectedTargetId: thug.id,
      memory: {
        ...session.memory,
        combat: { ...session.encounter, order: [hero.id, thug.id, "dock-thug-2"], turnIndex: 0 },
      },
    }
    const faces = [16, 5, 2, 1, 3, 2]
    const scene = actSceneCombat(adjacent, { kind: "attack", targetId: thug.id }, sequenceRng(faces))
    const authority = applyAuthoritativeCombat({
      memory: adjacent.memory,
      player: adjacent.player,
      inventory: adjacent.inventory,
      spells: adjacent.spells,
      command: { type: "act", action: { kind: "attack", targetId: thug.id } },
      rng: sequenceRng(faces),
    })
    expect(scene.session.encounter.fighters.map((fighter) => fighter.hp)).toEqual(
      authority.encounter.fighters.map((fighter) => fighter.hp),
    )
    expect(scene.session.player.hp).toBe(authority.player.hp)
    expect(scene.session.player.spellSlots).toEqual(authority.player.spellSlots)
  })

  it("lets the player walk a reachable cell without spending an action", () => {
    const { session } = startSceneCombat({ seed: "move", rng: sequenceRng([20, 1, 1]) })
    if (session.encounter.fighters.find((fighter) => fighter.id === session.encounter.order[session.encounter.turnIndex])?.team !== "player") {
      return
    }
    const moved = movePlayer(session, { row: 8, col: 6 })
    expect(moved.cells[session.player.id]).toEqual({ row: 8, col: 6 })
    expect(moved.moveLeft).toBeLessThan(session.moveLeft)
    expect(moved.encounter.revision).toBe(session.encounter.revision)
    expect(buildCombatSceneState(moved).reachable.length).toBeGreaterThan(0)
  })

  it("closes into melee without inventing a hit", () => {
    const { session } = startSceneCombat({ seed: "close", rng: sequenceRng([20, 2, 1]) })
    if (session.encounter.fighters.find((fighter) => fighter.id === session.encounter.order[session.encounter.turnIndex])?.team !== "player") {
      return
    }
    const before = session.encounter.fighters.map((fighter) => fighter.hp)
    const closed = closeForMelee(session, "dock-thug-1")
    const heroCell = closed.cells[session.player.id]!
    const thugCell = closed.cells["dock-thug-1"]!
    expect(inMeleeRange(heroCell, thugCell)).toBe(true)
    expect(closed.encounter.fighters.map((fighter) => fighter.hp)).toEqual(before)
    expect(closed.moveLeft).toBeLessThan(session.moveLeft)
  })

  it("ends the turn through the combat engine and can finish in victory loot", () => {
    const { session } = startSceneCombat({ seed: "end", rng: sequenceRng([20, 2, 1]) })
    const ended = endSceneTurn(session, sequenceRng([4, 1, 3, 1, 2, 1]))
    expect(ended.session.encounter.lastFeedback?.text).toBeTruthy()
    expect(["active", "defeat"]).toContain(ended.session.encounter.status)

    const wounded = {
      ...session,
      encounter: {
        ...session.encounter,
        order: [session.player.id, "dock-thug-1", "dock-thug-2"],
        turnIndex: 0,
        fighters: session.encounter.fighters.map((fighter) =>
          fighter.team === "enemy" ? { ...fighter, hp: 1, ac: 1 } : fighter,
        ),
      },
      cells: {
        ...session.cells,
        [session.player.id]: { row: 4, col: 4 },
        "dock-thug-1": { row: 3, col: 4 },
        "dock-thug-2": { row: 8, col: 11 },
      },
      selectedTargetId: "dock-thug-1",
    }
    wounded.memory = { combat: wounded.encounter }
    const first = actSceneCombat(wounded, { kind: "attack", targetId: "dock-thug-1" }, sequenceRng([19, 8, 1, 1, 1, 1]))
    expect(first.session.encounter.fighters.find((fighter) => fighter.id === "dock-thug-1")!.hp).toBe(0)

    if (first.session.encounter.status === "active") {
      const ready = {
        ...first.session,
        encounter: {
          ...first.session.encounter,
          turnIndex: first.session.encounter.order.indexOf(first.session.player.id),
          fighters: first.session.encounter.fighters.map((fighter) =>
            fighter.id === "dock-thug-2" ? { ...fighter, hp: 1, ac: 1 } : fighter,
          ),
        },
        cells: {
          ...first.session.cells,
          [first.session.player.id]: { row: 8, col: 10 },
          "dock-thug-2": { row: 8, col: 11 },
        },
        selectedTargetId: "dock-thug-2",
        presenting: false,
      }
      ready.memory = { combat: ready.encounter }
      const second = actSceneCombat(ready, { kind: "attack", targetId: "dock-thug-2" }, sequenceRng([18, 7]))
      expect(second.session.encounter.status).toBe("victory")
      expect(second.session.encounter.loot.length).toBeGreaterThan(0)
      expect(second.session.player.gold).toBeGreaterThan(DEMO_PLAYER.gold)
      expect(second.session.inventory.length).toBeGreaterThan(DEMO_BAG.length)
    }
  })

  it("builds a scene state with overlays and anim intents", () => {
    const { session } = startSceneCombat({ seed: "scene", rng: sequenceRng([17, 6, 5]) })
    const state = buildCombatSceneState(session)
    expect(state.units).toHaveLength(3)
    expect(state.camera.shot).toBeTruthy()
    expect(state.animByActorId[session.player.id]).toBeTruthy()
    expect(state.order).toHaveLength(3)
  })

  it("keeps defeat and victory poses after the authoritative fight ends", () => {
    const { session } = startSceneCombat({ seed: "poses", rng: sequenceRng([20, 2, 1]) })
    const fallen = {
      ...session.encounter,
      status: "defeat" as const,
      fighters: session.encounter.fighters.map((fighter) =>
        fighter.team === "player" ? { ...fighter, hp: 6 } : fighter,
      ),
    }
    expect(idleAnims(fallen)[session.player.id]).toBe("death")

    const won = {
      ...session.encounter,
      status: "victory" as const,
      fighters: session.encounter.fighters.map((fighter) =>
        fighter.team === "enemy" ? { ...fighter, hp: 0 } : fighter,
      ),
    }
    const poses = idleAnims(won)
    expect(poses[session.player.id]).toBe("victory")
    expect(poses["dock-thug-1"]).toBe("death")
    expect(poses["dock-thug-2"]).toBe("death")
    expect(
      buildCombatSceneState({
        ...session,
        encounter: fallen,
        anims: { ...session.anims, [session.player.id]: "idle" },
      }).units.find((unit) => unit.team === "player")?.anim,
    ).toBe("death")
  })
})
