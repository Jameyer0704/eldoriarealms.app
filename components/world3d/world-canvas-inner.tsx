"use client"

import { useEffect, useMemo, useState } from "react"
import { Canvas } from "@react-three/fiber"
import { ActorWorldProvider } from "@/lib/world3d/actors/actor-context"
import { PerfHud } from "@/components/world3d/perf-hud"
import { VirtualJoystick } from "@/components/world3d/virtual-joystick"
import {
  createWorldSceneHandle,
  initialQuality,
  profileFromTier,
  WorldScene,
} from "@/components/world3d/world-scene"
import type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"
import { joystickVisible } from "@/lib/world3d/core/input"
import type { PerfSample } from "@/lib/world3d/core/perf"
import type { QualityTier } from "@/lib/world3d/core/quality"
import "@/components/world3d/world3d.css"

export function WorldCanvasInner(props: WorldCanvasEngineProps) {
  const handle = useMemo(() => createWorldSceneHandle(), [])
  const [tier, setTier] = useState<QualityTier>(() =>
    initialQuality(props.quality, typeof window === "undefined" ? 1280 : window.innerWidth),
  )
  const [perf, setPerf] = useState<PerfSample>({
    fps: 0,
    frameMs: 0,
    drawCalls: 0,
    triangles: 0,
    quality: tier,
  })
  const [showStick, setShowStick] = useState(false)
  const [fov, setFov] = useState(40)
  const profile = profileFromTier(tier)
  const showHud =
    props.showPerfHud ?? (typeof process !== "undefined" && process.env.NODE_ENV !== "production")

  useEffect(() => {
    setTier(initialQuality(props.quality, window.innerWidth))
  }, [props.quality])

  useEffect(() => {
    const update = () => {
      setShowStick(
        joystickVisible({
          width: window.innerWidth,
          height: window.innerHeight,
          coarsePointer: window.matchMedia("(pointer: coarse)").matches,
        }),
      )
      setFov(window.innerWidth <= 480 ? 54 : window.innerWidth <= 820 ? 48 : 40)
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  return (
    <div className="world3d-root" data-testid="world3d-canvas">
      <Canvas
        shadows={profile.shadows}
        dpr={profile.dpr}
        gl={{ antialias: !profile.smaa, powerPreference: "high-performance", alpha: false }}
        camera={{ fov, near: 0.1, far: 140, position: [14, 13, 14] }}
        style={{ width: "100%", height: "100%" }}
        flat
      >
        <ActorWorldProvider value={{ showNameplates: true }}>
          <WorldScene
            props={props}
            profile={profile}
            onProfile={setTier}
            onPerf={setPerf}
            handle={handle}
          />
        </ActorWorldProvider>
      </Canvas>
      {showHud ? <PerfHud sample={perf} /> : null}
      {showStick ? (
        <VirtualJoystick
          onChange={(x, y) => {
            handle.joystick.current = { x, y }
          }}
        />
      ) : null}
      <div className="world3d-hint">Tap to move · drag to orbit · WASD</div>
    </div>
  )
}

export default WorldCanvasInner
