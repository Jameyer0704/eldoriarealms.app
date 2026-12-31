import { afterEach, describe, expect, it } from "vitest"
import * as THREE from "three"
import {
  createNavmesh,
  disposeActiveNavmesh,
  findPath,
} from "@/lib/world3d/core/navmesh"
import { disposeNavmeshSources, navmeshSourcesFromLevel } from "@/lib/world3d/core/navmesh-geometry"
import { HARBOR_GREYBOX_LEVEL } from "@/app/dev/world/harbor-greybox"
import { requireLevelDef } from "@/lib/world3d/levels/catalog"

afterEach(() => {
  disposeActiveNavmesh()
})

describe("world3d recast navmesh", () => {
  it("builds a navmesh from floor geometry and finds a straight path", async () => {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20))
    floor.position.set(0, -0.1, 0)
    floor.updateMatrixWorld(true)
    const handle = await createNavmesh([floor])
    const path = findPath([-6, 0, 0], [6, 0, 0])
    expect(path.length).toBeGreaterThanOrEqual(2)
    expect(path[0]![0]).toBeCloseTo(-6, 0)
    expect(path.at(-1)![0]).toBeCloseTo(6, 0)
    handle.dispose()
    floor.geometry.dispose()
  })

  it("routes around a blocking wall", async () => {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20))
    floor.position.set(0, -0.1, 0)
    floor.updateMatrixWorld(true)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 10))
    wall.position.set(0, 1.1, 0)
    wall.updateMatrixWorld(true)
    await createNavmesh([floor, wall])
    const path = findPath([-6, 0, 0], [6, 0, 0])
    expect(path.length).toBeGreaterThan(2)
    expect(path.some((p) => Math.abs(p[0]) < 0.4 && Math.abs(p[2]) < 4.2)).toBe(false)
    floor.geometry.dispose()
    wall.geometry.dispose()
  })

  it("accepts BufferGeometry sources", async () => {
    const geo = new THREE.BoxGeometry(16, 0.2, 16)
    geo.translate(0, -0.1, 0)
    await createNavmesh([geo])
    const path = findPath([-4, 0, -3], [4, 0, 3])
    expect(path.length).toBeGreaterThanOrEqual(2)
    geo.dispose()
  })

  it("paths across the harbor greybox from spawn toward the pier", async () => {
    const sources = navmeshSourcesFromLevel(HARBOR_GREYBOX_LEVEL)
    await createNavmesh(sources)
    const path = findPath(HARBOR_GREYBOX_LEVEL.spawn, [1.2, 0, 10.5])
    expect(path.length).toBeGreaterThanOrEqual(2)
    disposeNavmeshSources(sources)
  })

  it("paths across the authored harbor docks", async () => {
    const level = requireLevelDef("loc-harbor-docks")
    const sources = navmeshSourcesFromLevel(level)
    const handle = await createNavmesh(sources)
    const path = findPath(level.spawn, [0, 0, 6])
    expect(path.length).toBeGreaterThanOrEqual(2)
    expect(path.at(-1)![2]).toBeGreaterThan(4.5)
    const toOrren = handle.findPath(level.spawn, [6.8, 0, -3.6])
    expect(toOrren.length).toBeGreaterThanOrEqual(2)
    expect(toOrren.at(-1)![0]).toBeGreaterThan(5.5)
    expect(handle.closestPoint(level.spawn)![0]).toBeCloseTo(level.spawn[0], 0)
    disposeNavmeshSources(sources)
  })
})
