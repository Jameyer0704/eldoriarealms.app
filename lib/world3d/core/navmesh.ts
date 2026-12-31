import * as THREE from "three"
import { init, NavMeshQuery, type NavMesh } from "recast-navigation"
import { threeToSoloNavMesh } from "@recast-navigation/three"
import type { Vec3 } from "@/lib/world3d/types"
import type { Pathfinder } from "@/lib/world3d/core/pathfinder"
import { fromRecast, toRecast } from "@/lib/world3d/core/vec"

export type NavmeshGeometry = THREE.BufferGeometry | THREE.Mesh

export interface NavmeshConfig {
  cs?: number
  ch?: number
  walkableRadius?: number
  walkableHeight?: number
  walkableClimb?: number
  walkableSlopeAngle?: number
}

export interface NavmeshHandle extends Pathfinder {
  navMesh: NavMesh
  query: NavMeshQuery
  closestPoint(point: Vec3): Vec3 | null
  dispose(): void
}

const DEFAULT_CONFIG: Required<NavmeshConfig> = {
  cs: 0.22,
  ch: 0.18,
  walkableRadius: 0.38,
  walkableHeight: 1.7,
  walkableClimb: 0.35,
  walkableSlopeAngle: 48,
}

let initPromise: Promise<void> | null = null
let active: NavmeshHandle | null = null

export function ensureRecast(): Promise<void> {
  if (!initPromise) initPromise = init()
  return initPromise
}

function asMesh(source: NavmeshGeometry): { mesh: THREE.Mesh; owned: boolean } {
  if (source instanceof THREE.Mesh) {
    source.updateMatrixWorld(true)
    return { mesh: source, owned: false }
  }
  const mesh = new THREE.Mesh(source)
  mesh.updateMatrixWorld(true)
  return { mesh, owned: true }
}

/**
 * Build a recast solo navmesh from world geometry.
 * Accepts BufferGeometry (identity transform) or Mesh (uses matrixWorld).
 */
export async function createNavmesh(
  geometries: NavmeshGeometry[],
  config: NavmeshConfig = {},
): Promise<NavmeshHandle> {
  await ensureRecast()
  const meshes: THREE.Mesh[] = []
  for (const source of geometries) {
    meshes.push(asMesh(source).mesh)
  }

  const merged = { ...DEFAULT_CONFIG, ...config }
  const result = threeToSoloNavMesh(meshes, merged)
  if (!result.success || !result.navMesh) {
    throw new Error(result.error ?? "Failed to build navmesh")
  }

  const query = new NavMeshQuery(result.navMesh)
  query.defaultQueryHalfExtents = { x: 2.5, y: 2.5, z: 2.5 }

  const handle: NavmeshHandle = {
    navMesh: result.navMesh,
    query,
    findPath(from, to) {
      return findPathOn(query, from, to)
    },
    closestPoint(point) {
      const hit = query.findClosestPoint(toRecast(point))
      if (!hit.success) return null
      return fromRecast(hit.point)
    },
    dispose() {
      query.destroy()
      result.navMesh.destroy()
      if (active === handle) active = null
    },
  }

  if (active && active !== handle) active.dispose()
  active = handle
  return handle
}

function findPathOn(query: NavMeshQuery, from: Vec3, to: Vec3): Vec3[] {
  const start = query.findClosestPoint(toRecast(from))
  const end = query.findClosestPoint(toRecast(to))
  if (!start.success || !end.success) return []
  const result = query.computePath(start.point, end.point)
  if (!result.success || result.path.length === 0) return []
  return result.path.map(fromRecast)
}

/** Path on the navmesh created by the latest `createNavmesh` call. */
export function findPath(from: Vec3, to: Vec3): Vec3[] {
  if (!active) return []
  return active.findPath(from, to)
}

export function closestNavPoint(point: Vec3): Vec3 | null {
  if (!active) return null
  return active.closestPoint(point)
}

export function getActiveNavmesh(): NavmeshHandle | null {
  return active
}

export function createNavmeshPathfinder(handle: NavmeshHandle): Pathfinder {
  return {
    findPath: (from, to) => handle.findPath(from, to),
    closestPoint: (point) => handle.closestPoint(point),
  }
}

export function disposeActiveNavmesh(): void {
  active?.dispose()
  active = null
}
