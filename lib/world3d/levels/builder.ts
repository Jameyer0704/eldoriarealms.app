import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { LevelDef, PropPlacement } from "@/lib/world3d/types"
import { addEnvironment, environmentDrawCalls, loadTerrainTextures } from "./environment"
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
  for (const scene of byUrl.values()) {
    scene.updateMatrixWorld(true)
    tintKitMaterials(scene)
  }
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

const duskTint = new THREE.Color("#d4cbc2")

function tintKitMaterials(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const tinted = source.map((material) => {
      const clone = material.clone()
      const colored = clone as THREE.MeshStandardMaterial
      if (colored.color) colored.color.multiply(duskTint)
      return clone
    })
    mesh.material = Array.isArray(mesh.material) ? tinted : tinted[0]
  })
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

const hearthStone = new THREE.MeshStandardMaterial({ color: "#6d6258", roughness: 0.92 })
const hearthFire = new THREE.MeshStandardMaterial({
  color: "#ffb15a",
  emissive: "#ff8a3a",
  emissiveIntensity: 1.4,
  roughness: 0.4,
})

function buildHearth(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.28), hearthStone)
  back.position.set(0, 0.75, -0.28)
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.7), hearthStone)
  left.position.set(-0.72, 0.58, 0.05)
  const right = left.clone()
  right.position.x = 0.72
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.8), hearthStone)
  floor.position.set(0, 0.06, 0.08)
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.78, 7), hearthFire)
  fire.position.set(0, 0.52, 0.05)
  group.add(back, left, right, floor, fire)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.scale.setScalar(placement.scale ?? 1)
  group.name = "fx-hearth"
  return group
}

const chandelierMetal = new THREE.MeshStandardMaterial({ color: "#8a6840", metalness: 0.55, roughness: 0.4 })
const chandelierFlame = new THREE.MeshStandardMaterial({
  color: "#ffd089",
  emissive: "#ffb15a",
  emissiveIntensity: 1.5,
})

function buildChandelier(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 20), chandelierMetal)
  ring.rotation.x = Math.PI / 2
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), chandelierMetal)
  chain.position.y = 0.4
  group.add(ring, chain)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 6), chandelierMetal)
    candle.position.set(Math.cos(angle) * 0.55, 0.12, Math.sin(angle) * 0.55)
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), chandelierFlame)
    flame.position.set(candle.position.x, 0.28, candle.position.z)
    group.add(candle, flame)
  }
  group.position.set(placement.position[0], placement.position[1] + 2.55, placement.position[2])
  group.scale.setScalar(1.35)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-chandelier"
  return group
}

const tankardMat = new THREE.MeshStandardMaterial({ color: "#8d6238", roughness: 0.55, metalness: 0.15 })

function buildTankard(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.2, 10), tankardMat)
  cup.position.y = 0.1
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 10), tankardMat)
  handle.position.set(0.09, 0.11, 0)
  group.add(cup, handle)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-tankard"
  return group
}

const breadMat = new THREE.MeshStandardMaterial({ color: "#c49258", roughness: 0.85 })

function buildBread(placement: PropPlacement): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), breadMat)
  mesh.scale.set(1.3, 0.55, 0.8)
  mesh.position.set(placement.position[0], placement.position[1] + 0.08, placement.position[2])
  mesh.rotation.y = placement.rotationY ?? 0
  mesh.name = "fx-bread"
  return mesh
}

const treatyStoneMat = new THREE.MeshStandardMaterial({ color: "#8d8478", roughness: 0.94 })
const treatyCarveMat = new THREE.MeshStandardMaterial({ color: "#cfc3b0", roughness: 0.78 })

function buildTreatyStone(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const scale = placement.scale ?? 1
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.62, 0.28), treatyStoneMat)
  body.position.y = 0.86
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.34), treatyStoneMat)
  cap.position.y = 1.72
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.04), treatyCarveMat)
  face.position.set(0, 0.92, 0.16)
  group.add(body, cap, face)
  group.scale.setScalar(scale)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-treaty-stone"
  return group
}

const coralPale = new THREE.MeshStandardMaterial({ color: "#e7d7c8", roughness: 0.62 })
const coralGlow = new THREE.MeshStandardMaterial({
  color: "#9fe8d8",
  emissive: "#3ecfbf",
  emissiveIntensity: 0.85,
  roughness: 0.38,
})
const shrinePool = new THREE.MeshStandardMaterial({
  color: "#3d8f96",
  roughness: 0.18,
  metalness: 0.12,
  transparent: true,
  opacity: 0.82,
})

function buildCoralShrine(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.12, 20), shrinePool)
  pool.position.y = 0.04
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.28, 10), coralPale)
  base.position.y = 0.2
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.35, 8), coralPale)
  stem.position.y = 0.96
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 8, 16), coralPale)
  crown.rotation.x = Math.PI / 2
  crown.position.y = 1.68
  const hollow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), coralGlow)
  hollow.position.y = 1.18
  group.add(pool, base, stem, crown, hollow)
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.4
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 6), coralPale)
    branch.position.set(Math.cos(angle) * 0.42, 1.22, Math.sin(angle) * 0.42)
    branch.rotation.z = Math.cos(angle) * 0.55
    branch.rotation.x = Math.sin(angle) * 0.55
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), coralGlow)
    tip.position.set(Math.cos(angle) * 0.62, 1.52, Math.sin(angle) * 0.62)
    group.add(branch, tip)
  }
  group.scale.setScalar(placement.scale ?? 1)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-coral-shrine"
  return group
}

const winchIron = new THREE.MeshStandardMaterial({ color: "#4a4e52", metalness: 0.62, roughness: 0.38 })
const winchWood = new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.82 })
const winchChain = new THREE.MeshStandardMaterial({ color: "#2f3336", metalness: 0.7, roughness: 0.34 })

function buildWinch(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), winchWood)
  postL.position.set(-0.48, 0.68, 0)
  const postR = postL.clone()
  postR.position.x = 0.48
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.86, 12), winchIron)
  drum.rotation.z = Math.PI / 2
  drum.position.y = 1.12
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.52), winchIron)
  crank.position.set(0.62, 1.12, 0.18)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), winchWood)
  handle.position.set(0.62, 1.12, 0.42)
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), winchChain)
  chain.position.set(0, 0.52, 0.22)
  group.add(postL, postR, drum, crank, handle, chain)
  group.scale.setScalar(placement.scale ?? 1)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-winch"
  return group
}

const mooringIron = new THREE.MeshStandardMaterial({ color: "#5a534c", metalness: 0.55, roughness: 0.42 })
const mooringRope = new THREE.MeshStandardMaterial({ color: "#c4b08a", roughness: 0.9 })

function buildMooring(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.62, 8), mooringIron)
  post.position.y = 0.31
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 14), mooringIron)
  ring.position.set(0, 0.42, 0.12)
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 14), mooringRope)
  coil.rotation.x = Math.PI / 2
  coil.position.y = 0.05
  group.add(post, ring, coil)
  group.scale.setScalar(placement.scale ?? 1)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-mooring"
  return group
}

const poolStone = new THREE.MeshStandardMaterial({ color: "#6a7068", roughness: 0.9 })
const poolWater = new THREE.MeshStandardMaterial({
  color: "#2f5d62",
  roughness: 0.18,
  metalness: 0.22,
  transparent: true,
  opacity: 0.88,
})
const poolMoss = new THREE.MeshStandardMaterial({ color: "#4d6a48", roughness: 0.95 })

function buildPool(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const scale = placement.scale ?? 1
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 8, 28), poolStone)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.1
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.38, 28), poolWater)
  water.rotation.x = -Math.PI / 2
  water.position.y = 0.06
  const moss = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 6, 24), poolMoss)
  moss.rotation.x = Math.PI / 2
  moss.position.y = 0.04
  group.add(rim, water, moss)
  group.scale.setScalar(scale)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.name = "fx-pool"
  return group
}

const pressWood = new THREE.MeshStandardMaterial({ color: "#7a5432", roughness: 0.82 })
const pressIron = new THREE.MeshStandardMaterial({ color: "#5a534c", metalness: 0.45, roughness: 0.4 })
const pressFruit = new THREE.MeshStandardMaterial({ color: "#b5523a", roughness: 0.7 })

function buildPress(placement: PropPlacement): THREE.Group {
  const group = new THREE.Group()
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 1.15), pressWood)
  base.position.y = 0.09
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.42, 12), pressWood)
  tub.position.y = 0.38
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 8), pressIron)
  screw.position.y = 1.05
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12), pressWood)
  plate.position.y = 0.72
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.16), pressWood)
  beam.position.y = 1.62
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), pressWood)
  postL.position.set(-0.52, 0.84, 0)
  const postR = postL.clone()
  postR.position.x = 0.52
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), pressFruit)
  apple.position.set(0.22, 0.62, 0.12)
  group.add(base, tub, screw, plate, beam, postL, postR, apple)
  group.position.set(...placement.position)
  group.rotation.y = placement.rotationY ?? 0
  group.scale.setScalar(placement.scale ?? 1)
  group.name = "fx-press"
  return group
}

export function buildLevelObject(
  level: LevelDef,
  library: Map<string, THREE.Object3D>,
  textures: Awaited<ReturnType<typeof loadTerrainTextures>>,
): BuiltLevel {
  const group = new THREE.Group()
  group.name = level.locationId
  addEnvironment(level, group, textures)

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
    if (modelId === "fx-hearth") {
      for (const placement of placements) group.add(buildHearth(placement))
      continue
    }
    if (modelId === "fx-chandelier") {
      for (const placement of placements) group.add(buildChandelier(placement))
      continue
    }
    if (modelId === "fx-tankard") {
      for (const placement of placements) group.add(buildTankard(placement))
      continue
    }
    if (modelId === "fx-bread") {
      for (const placement of placements) group.add(buildBread(placement))
      continue
    }
    if (modelId === "fx-treaty-stone") {
      for (const placement of placements) group.add(buildTreatyStone(placement))
      continue
    }
    if (modelId === "fx-coral-shrine") {
      for (const placement of placements) group.add(buildCoralShrine(placement))
      continue
    }
    if (modelId === "fx-winch") {
      for (const placement of placements) group.add(buildWinch(placement))
      continue
    }
    if (modelId === "fx-mooring") {
      for (const placement of placements) group.add(buildMooring(placement))
      continue
    }
    if (modelId === "fx-pool") {
      for (const placement of placements) group.add(buildPool(placement))
      continue
    }
    if (modelId === "fx-press") {
      for (const placement of placements) group.add(buildPress(placement))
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
  const [library, textures] = await Promise.all([loadPropLibrary(level), loadTerrainTextures()])
  return buildLevelObject(level, library, textures)
}

/** Conservative draw-call estimate used by tests and the budget gate. */
export function estimateLevelDrawCalls(level: LevelDef): number {
  let calls = environmentDrawCalls(level)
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
      const per =
        modelId === "fx-lantern-string"
          ? 2
          : modelId === "fx-orrery"
            ? 10
            : modelId === "fx-hearth"
              ? 5
              : modelId === "fx-chandelier"
                ? 14
                : modelId === "fx-tankard"
                  ? 2
                  : modelId === "fx-treaty-stone"
                    ? 3
                    : modelId === "fx-coral-shrine"
                      ? 13
                      : modelId === "fx-winch"
                        ? 6
                        : modelId === "fx-mooring"
                          ? 3
                          : modelId === "fx-pool"
                            ? 3
                            : modelId === "fx-press"
                              ? 8
                              : 1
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
