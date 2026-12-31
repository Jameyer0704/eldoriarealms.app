"use client"

import { cellToWorld, parseCellKey } from "@/lib/world3d/combat3d"
import type { CombatSceneState } from "@/lib/world3d/combat3d"

function CellMark({
  state,
  keyId,
  color,
  opacity,
  y = 0.03,
}: {
  state: CombatSceneState
  keyId: string
  color: string
  opacity: number
  y?: number
}) {
  const cell = parseCellKey(keyId)
  if (!cell) return null
  const [x, , z] = cellToWorld(state.grid, cell, y)
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[state.grid.cellSize * 0.86, state.grid.cellSize * 0.86]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

export function CombatGridOverlay({ state }: { state: CombatSceneState }) {
  return (
    <group>
      {state.reachable.map((key) => (
        <CellMark
          key={`reach-${key}`}
          state={state}
          keyId={key}
          color="#3ee0d0"
          opacity={state.targeting === "spell" || state.targeting === "attack" ? 0.2 : 0.5}
          y={0.04}
        />
      ))}
      {state.attackRange.map((key) => (
        <CellMark key={`atk-${key}`} state={state} keyId={key} color="#f08a80" opacity={0.16} y={0.035} />
      ))}
      {state.spellRange.map((key) => (
        <CellMark key={`spl-${key}`} state={state} keyId={key} color="#a9bdf2" opacity={0.2} y={0.036} />
      ))}
      {state.aoeCells.map((key) => (
        <CellMark key={`aoe-${key}`} state={state} keyId={key} color="#ff9a2e" opacity={0.78} y={0.062} />
      ))}
      {state.pathPreview.map((cell, index) => {
        const [x, , z] = cellToWorld(state.grid, cell, 0.1)
        const last = index === state.pathPreview.length - 1
        return (
          <mesh key={`path-${cell.row},${cell.col}`} position={[x, 0.1, z]} raycast={() => null}>
            <sphereGeometry args={[last ? 0.2 : 0.13, 12, 12]} />
            <meshBasicMaterial color={last ? "#fff1c4" : "#ffe4a8"} />
          </mesh>
        )
      })}
    </group>
  )
}
