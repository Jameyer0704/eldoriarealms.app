import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { LevelDef, PropPlacement } from "@/lib/world3d/types"
import { getNavmeshGeometry } from "./navmesh"
import { getProp, packsForModelIds, propScale, PROP_REGISTRY } from "./props-registry"

export { getNavmeshGeometry }

export interface LevelBuildStats {
  drawCalls: number
  instancedGroups: number
  mergedMeshes: number
  propCount: number
}

export interface BuiltLevel {
  group: THREE.Group
  stats: LevelBuildStats
  lanternPositions: THREE.Vector3[]
}

const GROUND_COLORS: Record<string, string> = {
  quay: "#8a6a4a",
  cobble: "#7d6a58",
  wood: "#6b4630",
  tile: "#6e6258",
  grass: "#5d6b45",
  bridge: "#6a5344",
  sand: "#c2a275",
}

function groundColor(material?: string): string {
  return GROUND_COLORS[material ?? "quay"] ?? "#8a6a4a"
}

function makeLoader(): GLTFLoader {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  return loader
}

async function loadPack(url: string): Promise<THREE.Group> {
  const loader = makeLoader()
  const gltf = await loader.loadAsync(url)
  return gltf.scene
}

export async function loadPropLibrary(level: LevelDef): Promise<Map<string, THREE.Object3D>> {
  const urls = packsForModelIds(level.props.map((p) => p.modelId))
  const scenes = await Promise.all(urls.map(async (url) => [url, await loadPack(url)] as const))
  const byUrl = new Map(scenes)
  for (const scene of byUrl.values()) scene.updateMatrixWorld(true)
  const library = new Map<string, THREE.Object3D>()
  for (const placement of level.props) {
    if (library.has(placement.modelId)) continue
    const def = getProp(placement.modelId)
    if (!def.url) continue
    const scene = byUrl.get(def.url)
    const node = scene?.getObjectByName(def.node)
    if (!node) throw new Error(`Missing node ${def.node} in ${def.url}`)
    library.set(placement.modelId, node)
  }
  return library
}

function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = []
  root.updateWorldMatrix(true, true)
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh)
  })
  return meshes
}

function placementMatrix(placement: PropPlacement): THREE.Matrix4 {
  const scale = propScale(placement.modelId, placement.scale ?? 1)
  const matrix = new THREE.Matrix4()
  const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), placement.rotationY ?? 0)
  matrix.compose(
    new THREE.Vector3(...placement.position),
    quat,
    new THREE.Vector3(scale, scale, scale),
  )
  return matrix
}

function readFloatAttribute(attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.Float32BufferAttribute {
  const array = new Float32Array(attr.count * attr.itemSize)
  for (let i = 0; i < attr.count; i++) {
    for (let k = 0; k < attr.itemSize; k++) array[i * attr.itemSize + k] = attr.getComponent(i, k)
  }
  return new THREE.Float32BufferAttribute(array, attr.itemSize)
}

function prepareGeometry(mesh: THREE.Mesh): THREE.BufferGeometry {
  // Quantized KHR_mesh_quantization attributes must be expanded to floats before
  // baking the node transform. Writing transformed values back into normalized
  // integer buffers shreds the mesh.
  mesh.updateWorldMatrix(true, false)
  const source = mesh.geometry
  const geometry = new THREE.BufferGeometry()
  const position = source.getAttribute("position")
  if (!position) throw new Error(`Mesh ${mesh.name} has no positions`)
  geometry.setAttribute("position", readFloatAttribute(position))
  const normal = source.getAttribute("normal")
  if (normal) geometry.setAttribute("normal", readFloatAttribute(normal))
  const uv = source.getAttribute("uv")
  if (uv) geometry.setAttribute("uv", readFloatAttribute(uv))
  if (source.index) geometry.setIndex(source.index.clone())
  geometry.applyMatrix4(mesh.matrixWorld)
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals()
  if (!geometry.getAttribute("uv")) {
    const count = geometry.getAttribute("position").count
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2))
  }
  return geometry
}

function materialKey(material: THREE.Material | THREE.Material[]): string {
  const list = Array.isArray(material) ? material : [material]
  return list.map((m) => m.uuid).join("|")
}

const lanternRopeMaterial = new THREE.MeshStandardMaterial({ color: "#3b2a22", roughness: 0.9 })
const lanternBulbMaterial = new THREE.MeshStandardMaterial({
  color: "#ffd089",
  emissive: "#ffb15a",
  emissiveIntensity: 1.6,
  roughness: 0.35,
})

function buildLanternString(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const length = Math.max(2, (placement.scale ?? 1) * 6)
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, length, 6), lanternRopeMaterial)
  rope.rotation.z = Math.PI / 2
  rope.position.y = 3.15
  group.add(rope)
  const count = Math.max(3, Math.round(length / 1.15))
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 8), lanternBulbMaterial, count)
  const matrix = new THREE.Matrix4()
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    matrix.makeTranslation(-length / 2 + t * length, 2.92 - Math.sin(t * Math.PI) * 0.18, 0)
    bulbs.setMatrixAt(i, matrix)
  }
  bulbs.instanceMatrix.needsUpdate = true
  group.add(bulbs)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  return group
}

const orreryBrass = new THREE.MeshStandardMaterial({ color: "#c6a15a", metalness: 0.72, roughness: 0.32 })
const orrerySun = new THREE.MeshStandardMaterial({
  color: "#ffd089",
  emissive: "#ffb15a",
  emissiveIntensity: 1.1,
  roughness: 0.35,
})

function buildOrrery(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const scale = placement.scale ?? 1
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.16, 16), orreryBrass)
  base.position.y = 0.08
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 10), orreryBrass)
  stem.position.y = 0.58
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), orrerySun)
  sun.position.y = 1.16
  group.add(base, stem, sun)
  const rings: Array<[number, number, number]> = [
    [0.38, 0.35, 0],
    [0.56, -0.28, 0.4],
    [0.74, 0.62, -0.3],
  ]
  for (const [radius, tilt, yaw] of rings) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 8, 36), orreryBrass)
    ring.rotation.x = Math.PI / 2 + tilt
    ring.rotation.y = yaw
    ring.position.y = 1.16
    group.add(ring)
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), orreryBrass)
    bead.position.set(Math.cos(yaw) * radius, 1.16, Math.sin(yaw) * radius)
    group.add(bead)
  }
  group.scale.setScalar(scale)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-orrery"
  return group
}

function buildNet(placement: PropPlacement): THREE.Mesh {
  const scale = placement.scale ?? 1
  const geometry = new THREE.PlaneGeometry(2.4 * scale, 1.6 * scale, 6, 4)
  const material = new THREE.MeshStandardMaterial({
    color: "#e6d3a4",
    roughness: 0.9,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    wireframe: true,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...placement.position)
  mesh.rotation.y = placement.rotationY ?? 0
  mesh.position.y += 0.9 * scale
  return mesh
}

function addGround(level: LevelDef, group: THREE.Group) {
  const [width, depth] = level.ground.size
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ color: groundColor(level.ground.material), roughness: 0.92 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = level.spawn[1]
  ground.receiveShadow = true
  ground.name = "ground"
  group.add(ground)

  const outdoor = !["wood", "tile"].includes(level.ground.material ?? "")
  if (outdoor) {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 28, depth + 28),
      new THREE.MeshStandardMaterial({
        color: "#1d4d62",
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.92,
      }),
    )
    water.rotation.x = -Math.PI / 2
    water.position.y = level.spawn[1] - 0.55
    water.name = "water"
    group.add(water)
  }
}

export function buildLevelObject(level: LevelDef, library: Map<string, THREE.Object3D>): BuiltLevel {
  const group = new THREE.Group()
  group.name = level.locationId
  addGround(level, group)

  const byModel = new Map<string, PropPlacement[]>()
  for (const placement of level.props) {
    const list = byModel.get(placement.modelId) ?? []
    list.push(placement)
    byModel.set(placement.modelId, list)
  }

  const lanternPositions: THREE.Vector3[] = []
  const mergeBuckets = new Map<string, { material: THREE.Material | THREE.Material[]; geometries: THREE.BufferGeometry[] }>()
  let instancedGroups = 0
  let mergedMeshes = 0

  for (const [modelId, placements] of byModel) {
    const def = getProp(modelId)
    if (def.lantern) {
      for (const placement of placements) {
        const [, height] = [0, def.nativeSize[1] * propScale(modelId, placement.scale ?? 1)]
        lanternPositions.push(new THREE.Vector3(placement.position[0], placement.position[1] + height * 0.75, placement.position[2]))
      }
    }

    if (modelId === "fx-lantern-string") {
      for (const placement of placements) group.add(buildLanternString(placement))
      continue
    }
    if (modelId === "fx-net") {
      for (const placement of placements) group.add(buildNet(placement))
      continue
    }
    if (modelId === "fx-orrery") {
      for (const placement of placements) group.add(buildOrrery(placement))
      continue
    }

    const source = library.get(modelId)
    if (!source) throw new Error(`Prop library missing ${modelId}`)
    const meshes = collectMeshes(source)
    if (meshes.length === 0) throw new Error(`Prop ${modelId} has no meshes`)

    if (placements.length >= 2) {
      for (const mesh of meshes) {
        const geometry = prepareGeometry(mesh)
        const instanced = new THREE.InstancedMesh(geometry, mesh.material, placements.length)
        instanced.castShadow = true
        instanced.receiveShadow = true
        instanced.name = `${modelId}-instances`
        placements.forEach((placement, index) => {
          instanced.setMatrixAt(index, placementMatrix(placement))
        })
        instanced.instanceMatrix.needsUpdate = true
        group.add(instanced)
        instancedGroups += 1
      }
      continue
    }

    const placement = placements[0]
    const matrix = placementMatrix(placement)
    for (const mesh of meshes) {
      const geometry = prepareGeometry(mesh)
      geometry.applyMatrix4(matrix)
      const key = `${def.kit}:${materialKey(mesh.material)}`
      const bucket = mergeBuckets.get(key) ?? { material: mesh.material, geometries: [] }
      bucket.geometries.push(geometry)
      mergeBuckets.set(key, bucket)
    }
  }

  for (const [key, bucket] of mergeBuckets) {
    const merged = bucket.geometries.length === 1 ? bucket.geometries[0] : mergeGeometries(bucket.geometries, false)
    if (!merged) {
      for (const geometry of bucket.geometries) {
        const mesh = new THREE.Mesh(geometry, bucket.material)
        mesh.castShadow = true
        mesh.receiveShadow = true
        group.add(mesh)
        mergedMeshes += 1
      }
      continue
    }
    const mesh = new THREE.Mesh(merged, bucket.material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = `merged-${key}`
    group.add(mesh)
    mergedMeshes += 1
  }

  const stats: LevelBuildStats = {
    drawCalls: estimateLevelDrawCalls(level),
    instancedGroups,
    mergedMeshes,
    propCount: level.props.length,
  }
  return { group, stats, lanternPositions }
}

export async function buildLevel(level: LevelDef): Promise<BuiltLevel> {
  const library = await loadPropLibrary(level)
  return buildLevelObject(level, library)
}

/** Conservative draw-call estimate used by tests and the budget gate. */
export function estimateLevelDrawCalls(level: LevelDef): number {
  let calls = 1 // ground
  if (!["wood", "tile"].includes(level.ground.material ?? "")) calls += 1 // water
  const counts = new Map<string, number>()
  for (const placement of level.props) {
    counts.set(placement.modelId, (counts.get(placement.modelId) ?? 0) + 1)
  }
  const mergedKits = new Set<string>()
  for (const [modelId, count] of counts) {
    const def = PROP_REGISTRY[modelId]
    if (!def) {
      calls += count
      continue
    }
    if (def.kit === "fx") {
      const per = modelId === "fx-lantern-string" ? 2 : modelId === "fx-orrery" ? 10 : 1
      calls += count * per
      continue
    }
    if (count >= 2) calls += 1
    else mergedKits.add(def.kit)
  }
  calls += mergedKits.size
  return calls
}

export function levelPackUrls(level: LevelDef): string[] {
  return packsForModelIds(level.props.map((p) => p.modelId))
}
