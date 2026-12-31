"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { CanvasTexture, type Sprite, type SpriteMaterial } from "three"
import { chebyshev, parseCellKey } from "@/lib/world3d/combat3d"
import type { CombatFloat, CombatSceneState } from "@/lib/world3d/combat3d"

const FLOAT_COLORS: Record<CombatFloat["kind"], string> = {
  damage: "#f08a80",
  crit: "#ffe4a8",
  heal: "#8fd6a0",
  miss: "#d5deea",
  info: "#f6ecdc",
}

function FloatSprite({ entry }: { entry: CombatFloat }) {
  const ref = useRef<Sprite>(null)
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 320
    canvas.height = 160
    const ctx = canvas.getContext("2d")
    if (ctx) {
      ctx.clearRect(0, 0, 320, 160)
      ctx.font = entry.kind === "crit" ? "700 92px sans-serif" : entry.kind === "miss" ? "700 72px sans-serif" : "700 84px sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.lineWidth = 12
      ctx.strokeStyle = "rgba(10, 12, 18, 0.9)"
      ctx.strokeText(entry.text, 160, 80)
      ctx.fillStyle = FLOAT_COLORS[entry.kind]
      ctx.fillText(entry.text, 160, 80)
    }
    const next = new CanvasTexture(canvas)
    next.needsUpdate = true
    return next
  }, [entry.kind, entry.text])

  useEffect(() => () => texture.dispose(), [texture])

  useFrame(() => {
    const node = ref.current
    if (!node) return
    const age = Math.min(1, (Date.now() - entry.bornAt) / 1400)
    node.position.set(entry.position[0], entry.position[1] + age * 0.85, entry.position[2])
    const material = node.material as SpriteMaterial
    material.opacity = Math.max(0, 1 - age * 0.92)
  })

  const scale: [number, number, number] =
    entry.kind === "crit" ? [1.45, 0.72, 1] : entry.kind === "miss" ? [1.25, 0.62, 1] : [1.2, 0.6, 1]

  return (
    <sprite ref={ref} position={entry.position} scale={scale} raycast={() => null}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  )
}

export function CombatFloats({ floats }: { floats: CombatFloat[] }) {
  return (
    <group>
      {floats.map((entry) => (
        <FloatSprite key={entry.id} entry={entry} />
      ))}
    </group>
  )
}

export function RangeRings({ state }: { state: CombatSceneState }) {
  const hero = state.units.find((unit) => unit.team === "player")
  if (!hero || state.status !== "active") return null
  const melee = state.grid.cellSize * 1.2
  let spellCells = 0
  for (const key of state.spellRange) {
    const cell = parseCellKey(key)
    if (cell) spellCells = Math.max(spellCells, chebyshev(hero.cell, cell))
  }
  const spell = spellCells > 0 ? state.grid.cellSize * (spellCells + 0.45) : 0
  return (
    <group position={[hero.position[0], 0.05, hero.position[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[melee - 0.04, melee, 48]} />
        <meshBasicMaterial color="#f08a80" transparent opacity={0.7} />
      </mesh>
      {spell > 0 ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[spell - 0.05, spell, 64]} />
          <meshBasicMaterial color="#a9bdf2" transparent opacity={0.55} />
        </mesh>
      ) : null}
    </group>
  )
}
