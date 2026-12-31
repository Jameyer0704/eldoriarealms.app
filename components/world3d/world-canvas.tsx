"use client"

/**
 * Play-shell entry for the E1 WorldCanvas.
 * StageSlot lazy-loads this module and mounts the 3D world when worldCanvasReady is true.
 */
export { WorldCanvas } from "@/components/world3d/WorldCanvas"
export type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"

export const worldCanvasReady = true
