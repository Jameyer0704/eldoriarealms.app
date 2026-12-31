"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useMemo } from "react"
import { Vector3 } from "three"
import type { CombatCameraCue } from "@/lib/world3d/combat3d"

/** Demo camera that consumes E4 camera cues. E1's rig can replace this later. */
export function CombatCamera({ cue }: { cue: CombatCameraCue }) {
  const { camera } = useThree()
  const look = useMemo(() => new Vector3(), [])
  const desired = useMemo(() => new Vector3(), [])

  useFrame((_, delta) => {
    const alpha = 1 - Math.pow(0.001, delta)
    desired.set(cue.lookAt[0] + cue.distance * 0.62, cue.height, cue.lookAt[2] + cue.distance * 0.72)
    camera.position.lerp(desired, alpha)
    look.set(cue.lookAt[0], cue.lookAt[1], cue.lookAt[2])
    camera.lookAt(look)
  })

  return null
}
