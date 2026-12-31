import { describe, expect, it } from "vitest"
import { AnimationMachine } from "@/lib/world3d/actors/animation-machine"
import { IdleLifeController } from "@/lib/world3d/actors/idle-life"
import { MovementController } from "@/lib/world3d/actors/movement"
import { resolvePath, type Pathfinder } from "@/lib/world3d/actors/pathfinder"
import { ANIM_STATES } from "@/lib/world3d/actors/clips"

describe("animation state machine", () => {
  it("crossfades through every AnimState", () => {
    const machine = new AnimationMachine({ family: "humanoid" })
    for (const state of ANIM_STATES) {
      const snap = machine.setState(state)
      expect(snap.state).toBe(state)
      expect(snap.clip.length).toBeGreaterThan(0)
    }
    const idle = machine.setState("idle")
    expect(idle.previousClip).toBeTruthy()
    expect(idle.fadeSeconds).toBeGreaterThan(0)
  })

  it("returns to idle after a one-shot hit and holds death", () => {
    const machine = new AnimationMachine({ family: "humanoid" })
    machine.setState("hit")
    expect(machine.markClipFinished().state).toBe("idle")
    machine.setState("death")
    expect(machine.markClipFinished().state).toBe("death")
  })

  it("uses skeleton clips for undead idle and death", () => {
    const machine = new AnimationMachine({ family: "skeleton" })
    expect(machine.resolveClip("idle")).toBe("Skeletons_Idle")
    expect(machine.resolveClip("death")).toBe("Skeletons_Death")
    expect(machine.resolveClip("talk")).toBe("Skeletons_Taunt")
  })
})

describe("path-following movement", () => {
  it("uses an injected pathfinder and falls back to a straight line", () => {
    const finder: Pathfinder = {
      findPath: (from, to) => [from, [1, 0, 0], to],
    }
    expect(resolvePath(finder, [0, 0, 0], [2, 0, 0])).toEqual([
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ])
    expect(resolvePath(null, [0, 0, 0], [2, 0, 1])).toEqual([[2, 0, 1]])
    const broken: Pathfinder = {
      findPath: () => {
        throw new Error("navmesh down")
      },
    }
    expect(resolvePath(broken, [0, 0, 0], [3, 0, 0])).toEqual([[3, 0, 0]])
  })

  it("walks waypoints and arrives", () => {
    const mover = new MovementController([0, 0, 0], 0, {
      findPath: () => [
        [1, 0, 0],
        [1, 0, 1],
      ],
    })
    mover.moveTo([1, 0, 1])
    for (let i = 0; i < 80; i += 1) mover.tick(0.05)
    const snap = mover.snapshot()
    expect(snap.moving).toBe(false)
    expect(snap.position[0]).toBeCloseTo(1, 1)
    expect(snap.position[2]).toBeCloseTo(1, 1)
  })
})

describe("NPC idle life", () => {
  it("looks at a nearby player and requests idle variety", () => {
    const life = new IdleLifeController("npc", 2, { idleCycleSeconds: 0.2, lookRadius: 4 })
    const look = life.tick(0.016, "idle", [0, 0, 0], [0, 0, 2], false)
    expect(look.lookingAtPlayer).toBe(true)
    expect(look.lookYaw).not.toBeNull()
    let cycled = false
    for (let i = 0; i < 20; i += 1) {
      if (life.tick(0.05, "idle", [0, 0, 0], [0, 0, 2], false).requestIdleCycle) cycled = true
    }
    expect(cycled).toBe(true)
  })

  it("fires talk gestures while talking", () => {
    const life = new IdleLifeController("npc", 1, { talkGestureSeconds: 0.1 })
    let gestured = false
    for (let i = 0; i < 8; i += 1) {
      if (life.tick(0.05, "talk", [0, 0, 0], [1, 0, 0], false).requestTalkGesture) gestured = true
    }
    expect(gestured).toBe(true)
  })
})
