"use client"

import type { PerfSample } from "@/lib/world3d/core/perf"

export function PerfHud({ sample }: { sample: PerfSample }) {
  return (
    <div className="world3d-hud" data-testid="world3d-perf-hud">
      <div>
        <strong>{sample.fps.toFixed(0)}</strong> fps · {sample.frameMs.toFixed(1)} ms
      </div>
      <div>
        {sample.drawCalls} draws · {sample.triangles.toLocaleString()} tris
      </div>
      <div>quality {sample.quality}</div>
    </div>
  )
}
