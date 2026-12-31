import * as THREE from "three"
import type { LevelDef } from "@/lib/world3d/types"
import { sceneryFor } from "./environment"
import { getProp, propWorldSize } from "./props-registry"

function quad(
  positions: number[],
  indices: number[],
  ax: number,
  az: number,
  bx: number,
  bz: number,
  y: number,
) {
  const base = positions.length / 3
  positions.push(ax, y, az, bx, y, az, bx, y, bz, ax, y, bz)
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
}

function box(
  positions: number[],
  indices: number[],
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  rotY: number,
) {
  const hx = sx / 2
  const hy = sy / 2
  const hz = sz / 2
  const cos = Math.cos(rotY)
  const sin = Math.sin(rotY)
  const corners: [number, number, number][] = [
    [-hx, -hy, -hz],
    [hx, -hy, -hz],
    [hx, -hy, hz],
    [-hx, -hy, hz],
    [-hx, hy, -hz],
    [hx, hy, -hz],
    [hx, hy, hz],
    [-hx, hy, hz],
  ]
  const base = positions.length / 3
  for (const [x, y, z] of corners) {
    positions.push(cx + x * cos - z * sin, cy + y, cz + x * sin + z * cos)
  }
  const faces = [
    [0, 1, 2, 3],
    [4, 7, 6, 5],
    [0, 4, 5, 1],
    [1, 5, 6, 2],
    [2, 6, 7, 3],
    [3, 7, 4, 0],
  ]
  for (const [a, b, c, d] of faces) {
    indices.push(base + a, base + b, base + c, base + a, base + c, base + d)
  }
}

function geometryFrom(positions: number[], indices: number[], name: string): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.name = name
  return geometry
}

/**
 * Navmesh source for E1 recast: walkable triangles, then obstacle volumes.
 * Recast can bake the combined soup; walkable surfaces sit on the ground and docks.
 */
export function getNavmeshGeometry(level: LevelDef): THREE.BufferGeometry[] {
  const walkPos: number[] = []
  const walkIdx: number[] = []
  const obstPos: number[] = []
  const obstIdx: number[] = []

  const scenery = sceneryFor(level)
  const groundY = scenery.land.y
  if (level.locationId === "loc-lantern-bridge") {
    quad(walkPos, walkIdx, -18, -14.2, 18, -5.2, groundY)
    quad(walkPos, walkIdx, -18, 5.2, 18, 14.2, groundY)
  } else {
    quad(walkPos, walkIdx, scenery.land.minX, scenery.land.minZ, scenery.land.maxX, scenery.land.maxZ, groundY)
  }

  for (const placement of level.props) {
    const def = getProp(placement.modelId)
    const [w, h, d] = propWorldSize(placement.modelId, placement.scale ?? 1)
    const rot = placement.rotationY ?? 0
    const [x, y, z] = placement.position
    if (def.walkable) {
      const top = y + Math.max(0.08, h * 0.92)
      const hx = w / 2
      const hz = d / 2
      const cos = Math.cos(rot)
      const sin = Math.sin(rot)
      const corners = [
        [-hx, -hz],
        [hx, -hz],
        [hx, hz],
        [-hx, hz],
      ].map(([lx, lz]) => [x + lx * cos - lz * sin, z + lx * sin + lz * cos] as const)
      const base = walkPos.length / 3
      for (const [cx, cz] of corners) walkPos.push(cx, top, cz)
      walkIdx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    } else if (def.obstacle) {
      box(obstPos, obstIdx, x, y + h / 2, z, Math.max(0.4, w * 0.86), Math.max(0.6, h), Math.max(0.4, d * 0.86), rot)
    }
  }

  const walkable = geometryFrom(walkPos, walkIdx, `${level.locationId}-walkable`)
  const obstacles = geometryFrom(obstPos, obstIdx, `${level.locationId}-obstacles`)
  return [walkable, obstacles]
}
