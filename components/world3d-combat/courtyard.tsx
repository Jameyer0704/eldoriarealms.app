"use client"

import { useLayoutEffect, useMemo, useRef } from "react"
import { Color, Object3D, type InstancedMesh } from "three"
import { COURTYARD_GRID, cellToWorld, parseCellKey } from "@/lib/world3d/combat3d"
import type { CombatGridDef } from "@/lib/world3d/combat3d"

const WALL = "#2a211c"
const PILLAR = "#7a6554"
const LANTERN = "#f2be72"
const STONE = ["#6d5646", "#745c4a", "#655040", "#7a624e", "#5e4a3c"]

function Pillar({ grid, row, col }: { grid: CombatGridDef; row: number; col: number }) {
  const [x, , z] = cellToWorld(grid, { row, col }, 0)
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 1.7, 10]} />
        <meshStandardMaterial color={PILLAR} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.78, 0]} castShadow>
        <boxGeometry args={[0.7, 0.16, 0.7]} />
        <meshStandardMaterial color="#9a8b78" />
      </mesh>
    </group>
  )
}

function Lantern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 2.2, 8]} />
        <meshStandardMaterial color="#2a241e" />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color={LANTERN} emissive={LANTERN} emissiveIntensity={1.6} />
      </mesh>
      <pointLight position={[0, 2.25, 0]} color={LANTERN} intensity={8} distance={9} decay={2} />
    </group>
  )
}

function Cobbles({ grid }: { grid: CombatGridDef }) {
  const mesh = useRef<InstancedMesh>(null)
  const count = grid.rows * grid.cols
  const dummy = useMemo(() => new Object3D(), [])
  const tint = useMemo(() => new Color(), [])

  useLayoutEffect(() => {
    const node = mesh.current
    if (!node) return
    let index = 0
    for (let row = 0; row < grid.rows; row++) {
      for (let col = 0; col < grid.cols; col++) {
        const [x, , z] = cellToWorld(grid, { row, col }, 0)
        dummy.position.set(x, 0.012 + ((row + col) % 4) * 0.004, z)
        dummy.updateMatrix()
        node.setMatrixAt(index, dummy.matrix)
        node.setColorAt(index, tint.set(STONE[(row * 3 + col * 5) % STONE.length]))
        index += 1
      }
    }
    node.instanceMatrix.needsUpdate = true
    if (node.instanceColor) node.instanceColor.needsUpdate = true
  }, [dummy, grid, tint])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow raycast={() => null}>
      <boxGeometry args={[grid.cellSize * 0.94, 0.02, grid.cellSize * 0.94]} />
      <meshStandardMaterial roughness={0.86} metalness={0.04} />
    </instancedMesh>
  )
}

export function Courtyard({ grid = COURTYARD_GRID }: { grid?: CombatGridDef }) {
  const width = grid.cols * grid.cellSize
  const depth = grid.rows * grid.cellSize

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]} receiveShadow>
        <planeGeometry args={[width + 6, depth + 6]} />
        <meshStandardMaterial color="#1a1612" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#3a2c24" roughness={0.9} metalness={0.02} />
      </mesh>
      <Cobbles grid={grid} />
      {grid.blocked.map((key) => {
        const cell = parseCellKey(key)
        if (!cell) return null
        const [x, , z] = cellToWorld(grid, cell, 0)
        return (
          <mesh key={`block-${key}`} position={[x, 0.03, z]} receiveShadow raycast={() => null}>
            <boxGeometry args={[grid.cellSize * 0.92, 0.05, grid.cellSize * 0.92]} />
            <meshStandardMaterial color="#3d322b" roughness={0.88} />
          </mesh>
        )
      })}
      {grid.blocked.map((key) => {
        const cell = parseCellKey(key)
        if (!cell) return null
        return <Pillar key={key} grid={grid} row={cell.row} col={cell.col} />
      })}
      <mesh position={[0, 0.55, -depth / 2 - 0.4]} receiveShadow castShadow>
        <boxGeometry args={[width + 1.4, 1.1, 0.4]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[0, 0.55, depth / 2 + 0.4]} receiveShadow castShadow>
        <boxGeometry args={[width + 1.4, 1.1, 0.4]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[-width / 2 - 0.4, 0.55, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.4, 1.1, depth + 1.4]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <mesh position={[width / 2 + 0.4, 0.55, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.4, 1.1, depth + 1.4]} />
        <meshStandardMaterial color={WALL} />
      </mesh>
      <Lantern position={[-width / 2 + 0.4, 0, -depth / 2 + 0.4]} />
      <Lantern position={[width / 2 - 0.4, 0, -depth / 2 + 0.4]} />
      <Lantern position={[-width / 2 + 0.4, 0, depth / 2 - 0.4]} />
      <Lantern position={[width / 2 - 0.4, 0, depth / 2 - 0.4]} />
    </group>
  )
}
