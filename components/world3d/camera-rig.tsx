"use client"

import { useFrame, useThree } from "@react-three/fiber"
import type { MutableRefObject } from "react"
import type { CameraRigState } from "@/lib/world3d/core/camera"
import { cameraWorldPosition, dampDistance, stepCameraFollow } from "@/lib/world3d/core/camera"
import type { Vec3 } from "@/lib/world3d/types"

export function CameraRig({
  rig,
  player,
  desiredDistance,
}: {
  rig: MutableRefObject<CameraRigState>
  player: MutableRefObject<Vec3>
  desiredDistance: MutableRefObject<number>
}) {
  const camera = useThree((s) => s.camera)
  useFrame((_, dt) => {
    const next = stepCameraFollow(rig.current, player.current, dt)
    next.distance = dampDistance(next.distance, desiredDistance.current, dt)
    rig.current = next
    const pos = cameraWorldPosition(next)
    camera.position.set(pos[0], pos[1], pos[2])
    camera.lookAt(next.target[0], next.target[1], next.target[2])
  })
  return null
}
