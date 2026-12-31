"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { CanvasTexture } from "three"
import type { Group } from "three"
import type { CombatSceneUnit } from "@/lib/world3d/combat3d"

const PLAYER_BODY = "#ead7b0"
const PLAYER_TRIM = "#f2be72"
const THUG_A = "#c4534c"
const THUG_B = "#4f6ea3"

function bodyColor(unit: CombatSceneUnit): string {
  if (unit.team === "player") return PLAYER_BODY
  return unit.id.endsWith("2") ? THUG_B : THUG_A
}

function nearbyUnits(unit: CombatSceneUnit, units: CombatSceneUnit[]): CombatSceneUnit[] {
  return units
    .filter((other) => {
      if (other.hp <= 0 && other.id !== unit.id) return false
      const dx = other.position[0] - unit.position[0]
      const dz = other.position[2] - unit.position[2]
      return dx * dx + dz * dz < 5.2
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

function nameplateLift(unit: CombatSceneUnit, down: boolean, units: CombatSceneUnit[]): number {
  if (down) return 1.15
  const nearby = nearbyUnits(unit, units)
  const index = Math.max(0, nearby.findIndex((entry) => entry.id === unit.id))
  if (nearby.length <= 1) return unit.team === "player" ? 2.25 : 2.45
  return 2.2 + index * 0.95
}

function nameplateShift(unit: CombatSceneUnit, units: CombatSceneUnit[]): number {
  const nearby = nearbyUnits(unit, units)
  if (nearby.length <= 1) {
    if (unit.team === "player") return 0
    return unit.id.endsWith("2") ? 0.7 : -0.7
  }
  const index = Math.max(0, nearby.findIndex((entry) => entry.id === unit.id))
  const mid = (nearby.length - 1) / 2
  return (index - mid) * 1.85
}

function NameplateSprite({
  unit,
  down,
  units,
}: {
  unit: CombatSceneUnit
  down: boolean
  units: CombatSceneUnit[]
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 320
    canvas.height = 128
    const ctx = canvas.getContext("2d")
    if (ctx) {
      ctx.clearRect(0, 0, 320, 128)
      ctx.fillStyle = "rgba(14, 20, 32, 0.86)"
      ctx.strokeStyle = unit.active ? "rgba(242, 190, 114, 0.9)" : "rgba(185, 196, 210, 0.28)"
      ctx.lineWidth = 4
      roundRect(ctx, 8, 8, 304, unit.intent && unit.hp > 0 ? 112 : 88, 16)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = "#f6ecdc"
      ctx.font = "600 28px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(unit.name, 160, 42)
      ctx.fillStyle = "rgba(255,255,255,0.14)"
      ctx.fillRect(36, 56, 248, 12)
      ctx.fillStyle = unit.team === "enemy" ? "#f08a80" : "#8fd6a0"
      ctx.fillRect(36, 56, 248 * Math.max(0, unit.hp / unit.maxHp), 12)
      if (unit.intent && unit.hp > 0) {
        ctx.fillStyle = "#f0a3b5"
        ctx.font = "500 20px sans-serif"
        ctx.fillText(unit.intent.label, 160, 98)
      }
    }
    const next = new CanvasTexture(canvas)
    next.needsUpdate = true
    return next
  }, [unit.active, unit.hp, unit.intent, unit.maxHp, unit.name, unit.team])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <sprite
      position={[nameplateShift(unit, units), nameplateLift(unit, down, units), 0]}
      scale={
        nearbyUnits(unit, units).length > 1
          ? unit.intent && unit.hp > 0
            ? [1.45, 0.58, 1]
            : [1.45, 0.46, 1]
          : unit.intent && unit.hp > 0
            ? [1.7, 0.68, 1]
            : [1.7, 0.52, 1]
      }
      raycast={() => null}
    >
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  )
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function CombatActor({
  unit,
  units,
  onSelect,
  onHover,
}: {
  unit: CombatSceneUnit
  units: CombatSceneUnit[]
  onSelect?: (id: string) => void
  onHover?: (id: string | null) => void
}) {
  const group = useRef<Group>(null)
  const pose = useRef<Group>(null)
  const down = unit.hp <= 0 || unit.anim === "death"

  useFrame(({ clock }, delta) => {
    const node = group.current
    const inner = pose.current
    if (!node || !inner) return
    const follow = Math.min(1, delta * 9)
    node.position.x += (unit.position[0] - node.position.x) * follow
    node.position.z += (unit.position[2] - node.position.z) * follow
    const t = clock.getElapsedTime()
    inner.rotation.y = unit.facing
    if (down) {
      inner.rotation.z = Math.PI / 2
      node.position.y += (0.28 - node.position.y) * follow
      return
    }
    inner.rotation.z = 0
    const bob = unit.anim === "walk" || unit.anim === "run" ? Math.abs(Math.sin(t * 10)) * 0.08 : 0
    const lunge = unit.anim === "attack" || unit.anim === "cast" ? 0.18 : 0
    const hit = unit.anim === "hit" ? Math.sin(t * 30) * 0.05 : 0
    const victory = unit.anim === "victory" ? 0.08 + Math.abs(Math.sin(t * 4)) * 0.06 : 0
    node.position.y += (bob + victory - node.position.y) * Math.min(1, delta * 12)
    inner.position.x = Math.sin(unit.facing) * lunge + hit
    inner.position.z = Math.cos(unit.facing) * lunge
  })

  const ring =
    unit.highlight === "active"
      ? PLAYER_TRIM
      : unit.highlight === "target" || unit.highlight === "hover"
        ? "#f0a3b5"
        : unit.active
          ? PLAYER_TRIM
          : null

  return (
    <group
      ref={group}
      position={unit.position}
      onClick={(event) => {
        event.stopPropagation()
        onSelect?.(unit.id)
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover?.(unit.id)
      }}
      onPointerOut={() => onHover?.(null)}
    >
      <group ref={pose}>
        {ring ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} raycast={() => null}>
            <ringGeometry args={[0.46, 0.62, 32]} />
            <meshBasicMaterial color={ring} transparent opacity={0.95} />
          </mesh>
        ) : null}
        {unit.active ? (
          <pointLight position={[0, 2.1, 0]} color="#ffe4a8" intensity={5} distance={3.6} />
        ) : null}
        {unit.team === "enemy" ? (
          <mesh position={[0, 0.95, 0]}>
            <capsuleGeometry args={[0.62, 1.2, 4, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ) : null}
        <mesh position={[0, 0.72, 0]} castShadow>
          <capsuleGeometry args={[0.3, 0.74, 6, 14]} />
          <meshStandardMaterial
            color={unit.anim === "hit" ? "#f08a80" : bodyColor(unit)}
            roughness={0.48}
            emissive={unit.active ? "#3a2a12" : "#000000"}
            emissiveIntensity={unit.active ? 0.35 : 0}
          />
        </mesh>
        <mesh position={[0, 1.34, 0]} castShadow>
          <sphereGeometry args={[0.23, 16, 16]} />
          <meshStandardMaterial color={unit.team === "player" ? "#f6e6cc" : "#d7b496"} />
        </mesh>
        {unit.team === "player" ? (
          <mesh position={[0.24, 0.86, 0.12]} rotation={[0, 0, -0.6]} castShadow>
            <boxGeometry args={[0.06, 0.58, 0.06]} />
            <meshStandardMaterial color="#d5deea" metalness={0.45} roughness={0.28} />
          </mesh>
        ) : (
          <mesh position={[0.26, 0.82, 0.1]} rotation={[0.2, 0, -0.8]} castShadow>
            <boxGeometry args={[0.09, 0.52, 0.09]} />
            <meshStandardMaterial color="#8a8175" />
          </mesh>
        )}
      </group>
      <NameplateSprite unit={unit} down={down} units={units} />
    </group>
  )
}

export function CombatActors({
  units,
  onSelect,
  onHover,
}: {
  units: CombatSceneUnit[]
  onSelect?: (id: string) => void
  onHover?: (id: string | null) => void
}) {
  return (
    <group>
      {units.map((unit) => (
        <CombatActor key={unit.id} unit={unit} units={units} onSelect={onSelect} onHover={onHover} />
      ))}
    </group>
  )
}
