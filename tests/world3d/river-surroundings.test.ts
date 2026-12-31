import * as THREE from "three"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { LEVELS } from "@/lib/world3d/levels/catalog"
import { addEnvironment, banksFor, environmentDrawCalls, sceneryFor } from "@/lib/world3d/levels/environment"
import { estimateLevelDrawCalls } from "@/lib/world3d/levels/builder"

const inland = new Set([
  "loc-lantern-bridge",
  "loc-rivervale-quays",
  "loc-rivervale-priory",
  "loc-hesk-orchard",
  "loc-moonpetal-grove",
])

function build(level: (typeof LEVELS)[number]) {
  const texture = new THREE.Texture()
  const group = new THREE.Group()
  addEnvironment(level, group, { cobble: texture, planks: texture, dirt: texture, grass: texture, stone: texture })
  group.updateMatrixWorld(true)
  return group
}

describe("inland river surroundings", () => {
  beforeAll(() => {
    const context = new Proxy({}, {
      get: (_target, key) => key === "createLinearGradient"
        ? () => ({ addColorStop() {} })
        : key === "createRadialGradient"
          ? () => ({ addColorStop() {} })
          : () => {},
      set: () => true,
    })
    vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => context }) })
  })
  afterAll(() => vi.unstubAllGlobals())

  for (const level of LEVELS) {
    it(`${level.locationId} preserves scenery boundaries and draw budget`, () => {
      const group = build(level)
      const scenery = sceneryFor(level)
      const surroundings = group.children.filter((child) => child.userData.riverSurroundings) as THREE.Mesh[]
      expect(group.children.length).toBe(environmentDrawCalls(level))
      expect(estimateLevelDrawCalls(level)).toBeLessThan(150)
      if (!inland.has(level.locationId)) {
        expect(scenery.river).toBeUndefined()
        expect(surroundings).toHaveLength(0)
        return
      }

      expect(scenery.river).toBeDefined()
      expect(surroundings).toHaveLength(2)
      const river = scenery.river!
      const terrain = surroundings[0]
      // Enable raycasting only for this geometry inspection.
      const inspect = new THREE.Mesh(terrain.geometry, terrain.material)
      inspect.updateMatrixWorld(true)
      const hit = (x: number, z: number) =>
        new THREE.Raycaster(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0)).intersectObject(inspect)[0]
      const banks = banksFor(level)
      const land = scenery.land
      for (const bank of banks) {
        const cz = (bank.minZ + bank.maxZ) / 2
        expect(hit((bank.minX + bank.maxX) / 2, cz)).toBeUndefined()
        for (const x of [bank.minX - 1, bank.maxX + 1, -60, 60]) {
          expect(hit(x, cz)?.point.y).toBeGreaterThan(scenery.waterY)
        }
      }
      expect(hit(0, land.minZ - 2)?.point.y).toBeGreaterThan(scenery.waterY)
      expect(hit(0, river.maxZ + 2)?.point.y ?? (banks.length > 1 ? 0 : -100)).toBeGreaterThan(scenery.waterY)
      for (const x of [-60, 0, 60]) {
        const middle = river.minZ + 2
        expect(hit(x, middle)?.point.y).toBeUndefined()
      }
      for (const prop of level.props) {
        const [x, , z] = prop.position
        if (z > river.minZ && z < river.maxZ) {
          const found = hit(x, z)
          if (found && /boat|row|ferry|ship|dock/.test(prop.modelId)) {
            expect(found.point.y).toBeLessThan(scenery.waterY + 0.3)
          }
        }
      }
      const ray = new THREE.Raycaster(new THREE.Vector3(0, 30, land.minZ - 2), new THREE.Vector3(0, -1, 0))
      expect(ray.intersectObjects(surroundings)).toHaveLength(0)
    })
  }
})
