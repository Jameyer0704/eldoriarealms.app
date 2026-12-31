"use client"

import { COURTYARD_GRID, cellToWorld, parseCellKey } from "@/lib/world3d/combat3d"
import type { CombatGridDef } from "@/lib/world3d/combat3d"

const STONE = "#7d7062"
const STONE_DARK = "#564c43"
const WALL = "#3b342e"
const PILLAR = "#9a8a76"
const LANTERN = "#f2be72"

function Tile({
  grid,
  row,
  col,
  blocked,
}: {
  grid: CombatGridDef
  row: number
  col: number
  blocked: boolean
}) {
  const [x, , z] = cellToWorld(grid, { row, col }, 0)
  const checker = (row + col) % 2 === 0
  return (
    <mesh position={[x, -0.04, z]} receiveShadow raycast={() => null}>
      <boxGeometry args={[grid.cellSize * 0.98, 0.08, grid.cellSize * 0.98]} />
      <meshStandardMaterial color={blocked ? STONE_DARK : checker ? STONE : "#8a7b6c"} roughness={0.9} />
    </mesh>
  )
}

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

export function Courtyard({ grid = COURTYARD_GRID }: { grid?: CombatGridDef }) {
  const width = grid.cols * grid.cellSize
  const depth = grid.rows * grid.cellSize
  const tiles = []
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      tiles.push(
        <Tile
          key={`${row},${col}`}
          grid={grid}
          row={row}
          col={col}
          blocked={grid.blocked.includes(`${row},${col}`)}
        />,
      )
    }
  }

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]} receiveShadow>
        <planeGeometry args={[width + 6, depth + 6]} />
        <meshStandardMaterial color="#2a2622" roughness={1} />
      </mesh>
      {tiles}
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
