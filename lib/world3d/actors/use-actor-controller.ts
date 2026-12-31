"use client"

import { useCallback, useEffect, useMemo, useRef } from "react"
import type { ActorSpec, AnimState, Vec3 } from "@/lib/world3d/types"
import { AnimationMachine } from "@/lib/world3d/actors/animation-machine"
import { IdleLifeController, hashActorId } from "@/lib/world3d/actors/idle-life"
import { MovementController } from "@/lib/world3d/actors/movement"
import { lerpAngle, type Pathfinder } from "@/lib/world3d/actors/pathfinder"
import { getModelDef } from "@/lib/world3d/actors/registry"

export interface ActorControllerState {
  position: Vec3
  facing: number
  anim: AnimState
  moving: boolean
  clip: string
  fadeSeconds: number
}

export interface ActorController {
  spec: ActorSpec
  getState: () => ActorControllerState
  moveTo: (target: Vec3) => Vec3[]
  stop: () => void
  setAnim: (state: AnimState) => void
  tick: (dt: number, playerPosition?: Vec3 | null) => ActorControllerState
}

export function useActorController(
  spec: ActorSpec,
  pathfinder?: Pathfinder | null,
): ActorController {
  const def = getModelDef(spec.modelId)
  const movement = useMemo(
    () => new MovementController(spec.position, spec.facing ?? 0, pathfinder ?? null),
    // Identity change rebuilds the mover; later position writes sync below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec.id],
  )
  const machine = useMemo(
    () => new AnimationMachine({ family: def.family, attackStyle: def.attackStyle }),
    [def.family, def.attackStyle],
  )
  const idleLife = useMemo(
    () => new IdleLifeController(spec.kind, hashActorId(spec.id)),
    [spec.id, spec.kind],
  )
  const specRef = useRef(spec)
  useEffect(() => {
    specRef.current = spec
  }, [spec])

  useEffect(() => {
    movement.setPathfinder(pathfinder ?? null)
  }, [movement, pathfinder])

  useEffect(() => {
    const snap = movement.snapshot()
    const dx = snap.position[0] - spec.position[0]
    const dz = snap.position[2] - spec.position[2]
    if (!snap.moving && Math.hypot(dx, dz) > 0.001) {
      movement.teleport(spec.position, spec.facing)
    } else if (!snap.moving && spec.facing !== undefined) {
      movement.teleport(snap.position, spec.facing)
    }
  }, [movement, spec.facing, spec.position])

  useEffect(() => {
    if (spec.anim) machine.setState(spec.anim)
  }, [machine, spec.anim])

  const getState = useCallback((): ActorControllerState => {
    const move = movement.snapshot()
    const anim = machine.snapshot()
    return {
      position: move.position,
      facing: move.facing,
      anim: anim.state,
      moving: move.moving,
      clip: anim.clip,
      fadeSeconds: anim.fadeSeconds,
    }
  }, [machine, movement])

  const moveTo = useCallback(
    (target: Vec3) => {
      const path = movement.moveTo(target)
      machine.setState(movement.snapshot().running ? "run" : "walk")
      return path
    },
    [machine, movement],
  )

  const stop = useCallback(() => {
    movement.stop()
    if (machine.current === "walk" || machine.current === "run") machine.setState("idle")
  }, [machine, movement])

  const setAnim = useCallback(
    (state: AnimState) => {
      machine.setState(state)
    },
    [machine],
  )

  const tick = useCallback(
    (dt: number, playerPosition?: Vec3 | null) => {
      const move = movement.tick(dt)
      if (move.moving) {
        machine.setState(move.running ? "run" : "walk")
      } else if (machine.current === "walk" || machine.current === "run") {
        machine.setState(specRef.current.anim ?? "idle")
      }

      const life = idleLife.tick(dt, machine.current, move.position, playerPosition, move.moving)
      if (life.requestIdleCycle) machine.cycleIdle()
      if (life.requestTalkGesture) machine.cycleTalkGesture()
      if (life.lookYaw !== null && !move.moving) {
        movement.teleport(move.position, lerpAngle(move.facing, life.lookYaw, Math.min(1, dt * 4)))
      }
      return getState()
    },
    [getState, idleLife, machine, movement],
  )

  return useMemo(
    () => ({
      spec,
      getState,
      moveTo,
      stop,
      setAnim,
      tick,
    }),
    [getState, moveTo, setAnim, spec, stop, tick],
  )
}
