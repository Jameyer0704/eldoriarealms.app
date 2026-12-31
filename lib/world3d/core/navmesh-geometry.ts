import * as THREE from "three"
import type { LevelDef } from "@/lib/world3d/types"
import { collisionForProp, pierDeck, walkableDeck, type CollisionBox } from "@/lib/world3d/core/greybox"
import { isGreyboxLevel } from "@/lib/world3d/core/level-kind"
import { getNavmeshGeometry } from "@/lib/world3d/levels/navmesh"
import { sceneryFor } from "@/lib/world3d/levels/environment"
import type { NavmeshGeometry } from "@/lib/world3d/core/navmesh"

function boxMesh(box: CollisionBox): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(box.size[0], box.size[1], box.size[2]))
  mesh.position.set(box.position[0], box.position[1] + box.size[1] / 2, box.position[2])
  mesh.updateMatrixWorld(true)
  return mesh
}

/**
 * Road tiles and plank caps sit a few centimeters above the quay. Recast treats
 * those caps as islands, so snap near-ground walkable verts onto the land plane.
 * Raised docks stay at their own height.
 */
function flattenNearGround(geometry: THREE.BufferGeometry, groundY: number, tolerance = 0.5): void {
  const position = geometry.getAttribute("position")
  if (!position) return
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getY(i) - groundY) <= tolerance) position.setY(i, groundY)
  }
  position.needsUpdate = true
}

function landDeck(level: LevelDef): THREE.BufferGeometry {
  const land = sceneryFor(level).land
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        land.minX, land.y, land.minZ,
        land.maxX, land.y, land.minZ,
        land.maxX, land.y, land.maxZ,
        land.minX, land.y, land.maxZ,
      ],
      3,
    ),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.computeVertexNormals()
  geometry.name = `${level.locationId}-land`
  return geometry
}

/** Recast needs a solid walkable volume. E3 ships flat quads, so extrude them downward. */
function thickenWalkable(geometry: THREE.BufferGeometry, thickness = 0.24): THREE.BufferGeometry {
  const position = geometry.getAttribute("position")
  const index = geometry.getIndex()
  if (!position || !index) return geometry
  const positions: number[] = []
  const indices: number[] = []
  const vertCount = position.count
  for (let i = 0; i < vertCount; i++) {
    positions.push(position.getX(i), position.getY(i), position.getZ(i))
  }
  for (let i = 0; i < vertCount; i++) {
    positions.push(position.getX(i), position.getY(i) - thickness, position.getZ(i))
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    const b = index.getX(i + 1)
    const c = index.getX(i + 2)
    indices.push(a, b, c)
    indices.push(a + vertCount, c + vertCount, b + vertCount)
  }
  const thickened = new THREE.BufferGeometry()
  thickened.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  thickened.setIndex(indices)
  thickened.computeVertexNormals()
  thickened.name = `${geometry.name ?? "walkable"}-solid`
  return thickened
}

function greyboxSources(level: LevelDef): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [boxMesh(walkableDeck(level))]
  const pier = pierDeck(level)
  if (pier) meshes.push(boxMesh(pier))
  for (const prop of level.props) {
    const box = collisionForProp(prop)
    if (box) meshes.push(boxMesh(box))
  }
  return meshes
}

/** Walkable decks plus obstacle volumes. Greybox levels use primitive bounds; authored levels use E3 soup. */
export function navmeshSourcesFromLevel(level: LevelDef): NavmeshGeometry[] {
  if (isGreyboxLevel(level)) return greyboxSources(level)
  const [walkable, obstacles] = getNavmeshGeometry(level)
  const groundY = sceneryFor(level).land.y
  const sources: NavmeshGeometry[] = []
  if (walkable) {
    flattenNearGround(walkable, groundY)
    sources.push(thickenWalkable(walkable))
  }
  const land = landDeck(level)
  sources.push(thickenWalkable(land))
  land.dispose()
  if (obstacles && (obstacles.getAttribute("position")?.count ?? 0) > 0) sources.push(obstacles)
  walkable?.dispose()
  return sources
}

export function disposeNavmeshSources(sources: NavmeshGeometry[]): void {
  for (const source of sources) {
    if (source instanceof THREE.Mesh) source.geometry.dispose()
    else source.dispose()
  }
}

/** @deprecated Use disposeNavmeshSources. Kept for greybox mesh callers. */
export function disposeMeshes(meshes: THREE.Mesh[]): void {
  for (const mesh of meshes) {
    mesh.geometry.dispose()
  }
}
