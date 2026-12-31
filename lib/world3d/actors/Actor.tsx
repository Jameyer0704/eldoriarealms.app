"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useFrame } from "@react-three/fiber"
import {
  AnimationAction,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  type AnimationClip,
  type Group,
  type Object3D,
} from "three"
import type { ActorSpec, Vec3 } from "@/lib/world3d/types"
import { useActorWorld } from "@/lib/world3d/actors/actor-context"
import { isLoopingState } from "@/lib/world3d/actors/clips"
import { cloneActorScene, findClip, loadActorModel } from "@/lib/world3d/actors/loader"
import { Nameplate } from "@/lib/world3d/actors/nameplate"
import type { Pathfinder } from "@/lib/world3d/actors/pathfinder"
import { getModelDef } from "@/lib/world3d/actors/registry"
import { applyLook } from "@/lib/world3d/actors/tint"
import { useActorController } from "@/lib/world3d/actors/use-actor-controller"

export interface ActorProps {
  spec: ActorSpec
  pathfinder?: Pathfinder | null
  playerPosition?: Vec3 | null
  showNameplate?: boolean
}

export function Actor({ spec, pathfinder, playerPosition, showNameplate }: ActorProps) {
  const world = useActorWorld()
  const resolvedPathfinder = pathfinder ?? world.pathfinder ?? null
  const resolvedPlayer = playerPosition ?? world.playerPosition ?? null
  const nameplates = showNameplate ?? world.showNameplates ?? spec.kind !== "player"
  const controller = useActorController(spec, resolvedPathfinder)
  const controllerRef = useRef(controller)
  const specRef = useRef(spec)
  useEffect(() => {
    controllerRef.current = controller
  }, [controller])
  useEffect(() => {
    specRef.current = spec
  }, [spec])
  const def = getModelDef(spec.modelId)
  const group = useRef<Group>(null)
  const mixerRef = useRef<AnimationMixer | null>(null)
  const actionRef = useRef<AnimationAction | null>(null)
  const clipsRef = useRef<AnimationClip[]>([])
  const [scene, setScene] = useState<Object3D | null>(null)

  useEffect(() => {
    let cancelled = false
    loadActorModel(spec.modelId).then((loaded) => {
      if (cancelled) return
      const cloned = cloneActorScene(loaded.scene)
      applyLook(cloned, loaded.def.outfit, spec.tint)
      clipsRef.current = loaded.clips
      const mixer = new AnimationMixer(cloned)
      mixer.addEventListener("finished", () => {
        const live = controllerRef.current.getState()
        const requested = specRef.current.anim
        if (requested && requested === live.anim && requested !== "death") {
          controllerRef.current.setAnim(requested)
          return
        }
        if (!isLoopingState(live.anim) && live.anim !== "death") {
          controllerRef.current.setAnim("idle")
        }
      })
      mixerRef.current = mixer
      setScene(cloned)
    })
    return () => {
      cancelled = true
      mixerRef.current?.stopAllAction()
      mixerRef.current = null
      actionRef.current = null
    }
    // Reload when the model changes; tint is applied on the clone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.modelId])

  useEffect(() => {
    if (!scene) return
    applyLook(scene, def.outfit, spec.tint)
  }, [def.outfit, scene, spec.tint])

  const scale = spec.scale ?? def.scale ?? 1

  useFrame((_, dt) => {
    const live = controller.tick(dt, resolvedPlayer)
    const node = group.current
    if (node) {
      node.position.set(live.position[0], live.position[1], live.position[2])
      node.rotation.y = live.facing
    }

    const mixer = mixerRef.current
    if (!mixer || !scene) return
    const clip = findClip(clipsRef.current, live.clip)
    if (clip) {
      const current = actionRef.current
      if (!current || current.getClip().name !== clip.name) {
        const next = mixer.clipAction(clip)
        next.reset()
        next.enabled = true
        next.setLoop(isLoopingState(live.anim) ? LoopRepeat : LoopOnce, Infinity)
        next.clampWhenFinished = !isLoopingState(live.anim)
        next.play()
        if (current) current.crossFadeTo(next, Math.max(live.fadeSeconds, 0.12), false)
        actionRef.current = next
      } else if (
        specRef.current.anim === live.anim &&
        live.anim !== "death" &&
        !isLoopingState(live.anim) &&
        !current.isRunning()
      ) {
        current.reset()
        current.play()
      }
    }
    mixer.update(dt)
  })

  const placeholder = useMemo(
    () => (
      <mesh position={[0, 0.95, 0]}>
        <capsuleGeometry args={[0.28, 1.25, 4, 8]} />
        <meshStandardMaterial color="#6b5344" />
      </mesh>
    ),
    [],
  )

  return (
    <group ref={group} scale={scale}>
      {scene ? <primitive object={scene} /> : placeholder}
      <Nameplate name={spec.displayName} kind={spec.kind} visible={nameplates} />
    </group>
  )
}
