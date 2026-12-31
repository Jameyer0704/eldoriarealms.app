"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { CanvasTexture } from "three"
import type { Group, Sprite } from "three"
import * as THREE from "three"
import { Actor } from "@/lib/world3d/actors/Actor"
import { normalizeActorMaterials } from "@/lib/world3d/core/actor-materials"
import { enemyModelId, playerModelId } from "@/lib/game/play/world-stage-model"
import type { CombatSceneUnit } from "@/lib/world3d/combat3d"
import type { ActorSpec } from "@/lib/world3d/types"

const PLAYER_TRIM = "#f2be72"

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
  const sprite = useRef<Sprite>(null)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const projected = useMemo(() => new THREE.Vector3(), [])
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
      const plateName = unit.name.length > 18 ? `${unit.name.slice(0, 16).trimEnd()}…` : unit.name
      ctx.fillText(plateName, 160, 42)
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

  useFrame(() => {
    const node = sprite.current
    if (!node) return
    node.getWorldPosition(projected).project(camera)
    const x = ((projected.x + 1) / 2) * size.width
    const y = ((1 - projected.y) / 2) * size.height
    const phone = size.width <= 640
    const top = phone ? 186 : 64
    const bottom = size.height * (phone ? 0.52 : 0.64)
    node.visible = x > 16 && x < size.width - 16 && y > top && y < bottom
  })

  return (
    <sprite
      ref={sprite}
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

function unitSpec(unit: CombatSceneUnit, playerClass?: string | null, enemyId?: string | null): ActorSpec {
  return {
    id: unit.id,
    kind: unit.team === "player" ? "player" : "enemy",
    modelId: unit.team === "player" ? playerModelId(playerClass) : enemyModelId(enemyId ?? unit.id),
    displayName: unit.name,
    position: [0, 0, 0],
    facing: 0,
    anim: unit.anim,
  }
}

export function CombatActor({
  unit,
  units,
  playerClass,
  enemyId,
  onSelect,
  onHover,
}: {
  unit: CombatSceneUnit
  units: CombatSceneUnit[]
  playerClass?: string | null
  enemyId?: string | null
  onSelect?: (id: string) => void
  onHover?: (id: string | null) => void
}) {
  const group = useRef<Group>(null)
  const pose = useRef<Group>(null)
  const down = unit.hp <= 0 || unit.anim === "death"

  useFrame((_, delta) => {
    const node = group.current
    const inner = pose.current
    if (!node || !inner) return
    normalizeActorMaterials(node)
    const follow = Math.min(1, delta * 9)
    node.position.x += (unit.position[0] - node.position.x) * follow
    node.position.z += (unit.position[2] - node.position.z) * follow
    inner.rotation.y = unit.facing
    if (down) {
      node.position.y += (0.02 - node.position.y) * follow
      return
    }
    node.position.y += (0 - node.position.y) * Math.min(1, delta * 12)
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
        <mesh position={[0, 0.95, 0]}>
          <capsuleGeometry args={[0.62, 1.2, 4, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <Actor spec={unitSpec(unit, playerClass, enemyId)} showNameplate={false} />
      </group>
      <NameplateSprite unit={unit} down={down} units={units} />
    </group>
  )
}

export function CombatActors({
  units,
  playerClass,
  enemyIds,
  onSelect,
  onHover,
}: {
  units: CombatSceneUnit[]
  playerClass?: string | null
  enemyIds?: Record<string, string | undefined>
  onSelect?: (id: string) => void
  onHover?: (id: string | null) => void
}) {
  return (
    <group>
      {units.map((unit) => (
        <CombatActor
          key={unit.id}
          unit={unit}
          units={units}
          playerClass={playerClass}
          enemyId={enemyIds?.[unit.id]}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
    </group>
  )
}
