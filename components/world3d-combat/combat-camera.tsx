"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useMemo } from "react"
import { Vector3, type PerspectiveCamera } from "three"
import { applyHudSafeFrame } from "@/components/world3d/camera-rig"
import type { CombatCameraCue } from "@/lib/world3d/combat3d"

/** Demo camera that consumes E4 camera cues. E1's rig can replace this later. */
export function CombatCamera({ cue }: { cue: CombatCameraCue }) {
  const { camera, size } = useThree()
  const look = useMemo(() => new Vector3(), [])
  const desired = useMemo(() => new Vector3(), [])

  useFrame((_, delta) => {
    const alpha = 1 - Math.pow(0.001, delta)
    const phone = size.width <= 640
    const distance = cue.distance * (phone ? 1.08 : 0.9)
    const height = cue.height + (phone ? 1.6 : -0.4)
    desired.set(cue.lookAt[0] + distance * 0.58, height, cue.lookAt[2] + distance * 0.68)
    camera.position.lerp(desired, alpha)
    look.set(cue.lookAt[0], cue.lookAt[1] + (phone ? 0.35 : 0.15), cue.lookAt[2])
    camera.lookAt(look)
    const perspective = camera as PerspectiveCamera
    applyHudSafeFrame(perspective, size.width, size.height)
  })

  return null
}
