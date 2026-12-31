"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef, type MutableRefObject } from "react"
import type { PerspectiveCamera } from "three"
import type { CameraRigState } from "@/lib/world3d/core/camera"
import {
  cameraWorldPosition,
  dampDistance,
  playCameraDistance,
  stepCameraFollow,
} from "@/lib/world3d/core/camera"
import type { Vec3 } from "@/lib/world3d/types"

/** Lift the look-at point so the hero and nearby NPCs sit above the story plate. */
export function applyHudSafeFrame(camera: PerspectiveCamera, width: number, height: number) {
  if (width <= 0 || height <= 0) return
  const mobile = width <= 640
  const shift = Math.round(height * (mobile ? 0.268 : 0.332))
  camera.setViewOffset(width, height, 0, shift, width, height)
}

export function CameraRig({
  rig,
  player,
  desiredDistance,
  hudSafeFrame = false,
}: {
  rig: MutableRefObject<CameraRigState>
  player: MutableRefObject<Vec3>
  desiredDistance: MutableRefObject<number>
  hudSafeFrame?: boolean
}) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const playWidth = useRef(0)
  useFrame((_, dt) => {
    if (hudSafeFrame && size.width > 0) {
      const nextPlay = playCameraDistance(size.width)
      if (playWidth.current !== nextPlay) {
        playWidth.current = nextPlay
        desiredDistance.current = nextPlay
        rig.current = { ...rig.current, distance: nextPlay }
      }
    }
    const next = stepCameraFollow(rig.current, player.current, dt)
    next.distance = dampDistance(next.distance, desiredDistance.current, dt)
    rig.current = next
    const pos = cameraWorldPosition(next)
    camera.position.set(pos[0], pos[1], pos[2])
    camera.lookAt(next.target[0], next.target[1], next.target[2])
    const perspective = camera as PerspectiveCamera
    if (hudSafeFrame) applyHudSafeFrame(perspective, size.width, size.height)
    else if (perspective.view?.enabled) perspective.clearViewOffset()
  })
  return null
}
