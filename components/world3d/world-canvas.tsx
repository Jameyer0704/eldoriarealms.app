"use client"

import type { WorldCanvasProps } from "@/lib/world3d/types"

/**
 * Host slot for the E1 WorldCanvas. The 3D engine is not in this cutover.
 * StageSlot keeps SceneStage mounted while this flag stays false.
 */
export const worldCanvasReady: boolean = false

export function WorldCanvas(_props: WorldCanvasProps) {
  return null
}
