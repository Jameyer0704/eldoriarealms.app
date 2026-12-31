"use client"

import dynamic from "next/dynamic"
import type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"
import "@/components/world3d/world3d.css"

const WorldCanvasInner = dynamic(() => import("./world-canvas-inner"), {
  ssr: false,
  loading: () => <div className="world3d-loading">Lighting the quay…</div>,
})

/** Lazy-loaded Three.js / R3F world view. Safe to import from server components. */
export function WorldCanvas(props: WorldCanvasEngineProps) {
  return (
    <div
      className={props.className}
      style={{ position: "relative", width: "100%", height: "100%", minHeight: "100%" }}
    >
      <WorldCanvasInner {...props} />
    </div>
  )
}

export type { WorldCanvasEngineProps }
