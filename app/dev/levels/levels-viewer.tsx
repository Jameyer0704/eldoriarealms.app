"use client"

import { OrbitControls } from "@react-three/drei"
import { Canvas, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useState } from "react"
import * as THREE from "three"
import { LEVELS, getLevelDef } from "@/lib/world3d/levels/catalog"
import { buildLevel, estimateLevelDrawCalls } from "@/lib/world3d/levels/builder"
import type { Exit, Hotspot, LevelDef } from "@/lib/world3d/types"

const HOTSPOT_COLORS: Record<Hotspot["kind"], string> = {
  npc: "#f2be72",
  item: "#7fd1c8",
  examine: "#f0a3b5",
  door: "#a9bdf2",
}

function LevelScene({ level, showLabels }: { level: LevelDef; showLabels: boolean }) {
  const [group, setGroup] = useState<THREE.Group | null>(null)
  const [lanterns, setLanterns] = useState<THREE.Vector3[]>([])
  const [error, setError] = useState<string | null>(null)
  const { gl, camera } = useThree()
  const interior = level.ground.material === "wood" || level.ground.material === "tile"

  useEffect(() => {
    let cancelled = false
    setGroup(null)
    setError(null)
    buildLevel(level)
      .then((built) => {
        if (cancelled) return
        setGroup(built.group)
        setLanterns(built.lanternPositions.slice(0, 8))
        const calls = gl.info.render.calls
        ;(window as unknown as { __LEVEL_DRAW_CALLS?: number }).__LEVEL_DRAW_CALLS = calls
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [level, gl])

  useEffect(() => {
    const cx = (level.bounds.min[0] + level.bounds.max[0]) / 2
    const cz = (level.bounds.min[2] + level.bounds.max[2]) / 2
    const span = Math.max(level.bounds.max[0] - level.bounds.min[0], level.bounds.max[2] - level.bounds.min[2])
    const interior = level.ground.material === "wood" || level.ground.material === "tile"
    const pull = interior ? 0.7 : 0.78
    camera.position.set(cx + span * pull, span * (interior ? 0.5 : 0.52), cz + span * (pull + 0.08))
    camera.lookAt(cx, interior ? 2.1 : 1.8, cz)
  }, [camera, level])

  if (error) return null

  return (
    <>
      <color attach="background" args={[interior ? "#24343c" : "#243848"]} />
      <fog attach="fog" args={interior ? ["#4d5e66", 36, 120] : ["#5a6c74", 42, 150]} />
      <hemisphereLight args={interior ? ["#c9d4d8", "#2c383c", 0.72] : ["#b7c9d2", "#24343c", 0.95]} />
      <ambientLight intensity={interior ? 0.26 : 0.22} color={interior ? "#e0d4c8" : "#d2c6ba"} />
      <directionalLight
        castShadow
        position={[16, 22, 10]}
        intensity={interior ? 0.78 : 1.05}
        color={interior ? "#f0e0d0" : "#e8d0ba"}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
      {lanterns.map((pos, index) => (
        <pointLight key={index} position={pos} intensity={interior ? 4.6 : 7.4} distance={interior ? 7.5 : 11} color="#ffc48a" />
      ))}
      {group ? <primitive object={group} /> : null}
      {showLabels
        ? level.hotspots.map((hotspot) => (
            <Marker key={hotspot.id} position={hotspot.position} color={HOTSPOT_COLORS[hotspot.kind]} label={hotspot.label} />
          ))
        : null}
      {showLabels
        ? level.exits.map((exit) => <ExitMarker key={exit.id} exit={exit} />)
        : null}
      {showLabels ? (
        <mesh position={level.spawn}>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial color="#fff4d2" emissive="#ffe4a8" emissiveIntensity={0.8} />
        </mesh>
      ) : null}
      <OrbitControls makeDefault target={[(level.bounds.min[0] + level.bounds.max[0]) / 2, 1.2, (level.bounds.min[2] + level.bounds.max[2]) / 2]} />
    </>
  )
}

function Marker({ position, color, label }: { position: [number, number, number]; color: string; label: string }) {
  return (
    <group position={[position[0], position[1] + 1.7, position[2]]}>
      <mesh>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
      <sprite position={[0, 0.28, 0]} scale={[Math.max(0.85, label.length * 0.055), 0.16, 1]}>
        <spriteMaterial map={labelTexture(label)} transparent depthTest={false} />
      </sprite>
    </group>
  )
}

function ExitMarker({ exit }: { exit: Exit }) {
  return (
    <group position={[exit.position[0], exit.position[1] + 0.08, exit.position[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.78, 24]} />
        <meshStandardMaterial color="#9ad7ff" emissive="#6eb6e8" emissiveIntensity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <Marker position={[0, 0, 0]} color="#9ad7ff" label={exit.label} />
    </group>
  )
}

const labelCache = new Map<string, THREE.CanvasTexture>()

function labelTexture(label: string): THREE.CanvasTexture {
  const cached = labelCache.get(label)
  if (cached) return cached
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "rgba(20, 12, 10, 0.72)"
    ctx.fillRect(0, 0, 256, 64)
    ctx.fillStyle = "#f6ecdc"
    ctx.font = "28px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(label, 128, 34, 240)
  }
  const texture = new THREE.CanvasTexture(canvas)
  labelCache.set(label, texture)
  return texture
}

function DrawCallProbe({ onCalls }: { onCalls: (calls: number) => void }) {
  const { gl } = useThree()
  useEffect(() => {
    let frame = 0
    const id = window.setInterval(() => {
      frame = gl.info.render.calls
      onCalls(frame)
    }, 400)
    return () => window.clearInterval(id)
  }, [gl, onCalls])
  return null
}

export function LevelsViewer() {
  const [locationId, setLocationId] = useState(LEVELS[0]?.locationId ?? "loc-harbor-docks")
  const [calls, setCalls] = useState(0)
  const [showLabels, setShowLabels] = useState(false)
  const level = useMemo(() => getLevelDef(locationId) ?? LEVELS[0], [locationId])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requested = params.get("level")
    if (requested && getLevelDef(requested)) setLocationId(requested)
  }, [])

  if (!level) return <p>No levels authored.</p>

  return (
    <div style={{ minHeight: "100vh", background: "#140e12", color: "#f6ecdc", fontFamily: "sans-serif" }}>
      <header style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 16px", flexWrap: "wrap" }}>
        <strong>E3 levels</strong>
        <label>
          Location{" "}
          <select
            value={level.locationId}
            onChange={(event) => {
              const next = event.target.value
              setLocationId(next)
              const url = new URL(window.location.href)
              url.searchParams.set("level", next)
              window.history.replaceState(null, "", url)
            }}
          >
            {LEVELS.map((entry) => (
              <option key={entry.locationId} value={entry.locationId}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <span>
          draw calls {calls} · estimate {estimateLevelDrawCalls(level)} · props {level.props.length}
        </span>
        <label>
          <input type="checkbox" checked={showLabels} onChange={(event) => setShowLabels(event.target.checked)} /> Show markers
        </label>
      </header>
      <div style={{ height: "calc(100vh - 64px)" }}>
        <Canvas shadows camera={{ fov: 40, near: 0.1, far: 320 }} gl={{ antialias: true }}>
          <LevelScene key={level.locationId} level={level} showLabels={showLabels} />
          <DrawCallProbe onCalls={setCalls} />
        </Canvas>
      </div>
    </div>
  )
}
