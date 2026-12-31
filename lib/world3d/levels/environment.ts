import * as THREE from "three"
import type { LevelDef } from "@/lib/world3d/types"

export type BackdropKind = "harbor" | "sea" | "river" | "town" | "interior"

export interface LandRect {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  y: number
}

export interface LevelScenery {
  interior: boolean
  water: boolean
  waterY: number
  land: LandRect
  banks?: LandRect[]
  backdrop: BackdropKind
  groundTexture: "cobble" | "dirt" | "planks" | "grass" | "stone"
  pathTexture: "cobble" | "planks" | "stone" | "dirt" | "grass"
  path?: LandRect
  paths?: LandRect[]
  patches?: LandRect[]
  canal?: LandRect
  horizon: "land" | "sea" | "none"
  /** Decorative river channel; surrounding banks do not expand the playable area. */
  river?: { minZ: number; maxZ: number }
}

const TEXTURE_URLS = {
  cobble: "/models/env/textures/cobble.webp",
  planks: "/models/env/textures/planks.webp",
  dirt: "/models/env/textures/dirt.webp",
  grass: "/models/env/textures/grass.webp",
  stone: "/models/env/textures/stone.webp",
} as const

export const TERRAIN_TEXTURE_URLS = Object.values(TEXTURE_URLS)

const SCENERY: Record<string, LevelScenery> = {
  "loc-harbor-docks": {
    interior: false,
    water: true,
    waterY: -0.82,
    land: { minX: -16, maxX: 16, minZ: -11.2, maxZ: 3.5, y: 0 },
    backdrop: "harbor",
    groundTexture: "cobble",
    pathTexture: "planks",
    path: { minX: -13.5, maxX: 12.5, minZ: -2.4, maxZ: 1.6, y: 0.03 },
    patches: [
      { minX: -15.4, maxX: -11.2, minZ: -10.6, maxZ: -6.4, y: 0.02 },
      { minX: 10.4, maxX: 15.2, minZ: -10.4, maxZ: -5.6, y: 0.02 },
    ],
    horizon: "sea",
  },
  "loc-salt-market": {
    interior: false,
    water: false,
    waterY: -0.8,
    land: { minX: -15, maxX: 15, minZ: -10, maxZ: 10, y: 0 },
    backdrop: "town",
    groundTexture: "dirt",
    pathTexture: "cobble",
    path: { minX: -12.5, maxX: 12.5, minZ: -1.7, maxZ: 1.8, y: 0.03 },
    patches: [
      { minX: -14.4, maxX: -9.2, minZ: 5.4, maxZ: 9.4, y: 0.02 },
      { minX: 8.6, maxX: 14.2, minZ: -9.4, maxZ: -5.2, y: 0.02 },
      { minX: -14.2, maxX: -10.4, minZ: -9.2, maxZ: -5.6, y: 0.02 },
    ],
    horizon: "land",
  },
  "loc-lantern-lark": {
    interior: true,
    water: false,
    waterY: 0,
    land: { minX: -9, maxX: 9, minZ: -7, maxZ: 7, y: 0 },
    backdrop: "town",
    groundTexture: "planks",
    pathTexture: "planks",
    horizon: "land",
  },
  "loc-salt-archive": {
    interior: true,
    water: false,
    waterY: 0,
    land: { minX: -9, maxX: 9, minZ: -7, maxZ: 7, y: 0 },
    backdrop: "town",
    groundTexture: "stone",
    pathTexture: "stone",
    horizon: "land",
  },
  "loc-maren-manor": {
    interior: true,
    water: false,
    waterY: 0,
    land: { minX: -9, maxX: 9, minZ: -7, maxZ: 7, y: 0 },
    backdrop: "town",
    groundTexture: "planks",
    pathTexture: "planks",
    horizon: "land",
  },
  "loc-tide-observatory": {
    interior: false,
    water: true,
    waterY: -1.15,
    land: { minX: -10.5, maxX: 10.5, minZ: -9.2, maxZ: 6.4, y: 0 },
    backdrop: "sea",
    groundTexture: "grass",
    pathTexture: "cobble",
    path: { minX: -1.6, maxX: 1.6, minZ: -6.2, maxZ: 6.2, y: 0.03 },
    patches: [
      { minX: -10.1, maxX: -5.4, minZ: 2.2, maxZ: 6.0, y: 0.02 },
      { minX: 5.6, maxX: 10.1, minZ: 1.6, maxZ: 5.8, y: 0.02 },
    ],
    horizon: "sea",
  },
  "loc-lantern-bridge": {
    interior: false,
    water: true,
    waterY: -0.95,
    land: { minX: -18, maxX: 18, minZ: -14.2, maxZ: -5.2, y: 0 },
    banks: [
      { minX: -18, maxX: 18, minZ: -14.2, maxZ: -5.2, y: 0 },
      { minX: -18, maxX: 18, minZ: 5.2, maxZ: 14.2, y: 0 },
    ],
    backdrop: "river",
    groundTexture: "grass",
    pathTexture: "cobble",
    paths: [
      { minX: -14.5, maxX: 14.5, minZ: -10.4, maxZ: -6.6, y: 0.03 },
      { minX: -14.5, maxX: 14.5, minZ: 6.6, maxZ: 10.2, y: 0.03 },
    ],
    patches: [
      { minX: -17.2, maxX: -11.4, minZ: -13.6, maxZ: -10.6, y: 0.02 },
      { minX: 11.2, maxX: 17.2, minZ: 10.6, maxZ: 13.6, y: 0.02 },
      { minX: -8.4, maxX: -3.2, minZ: -13.4, maxZ: -10.8, y: 0.02 },
    ],
    horizon: "sea",
    river: { minZ: -5.2, maxZ: 5.2 },
  },
  "loc-rivervale-quays": {
    interior: false,
    water: true,
    waterY: -0.78,
    land: { minX: -16, maxX: 16, minZ: -12.4, maxZ: 3.4, y: 0 },
    backdrop: "river",
    groundTexture: "cobble",
    pathTexture: "planks",
    path: { minX: -13.8, maxX: 13.8, minZ: -2.6, maxZ: 1.5, y: 0.03 },
    patches: [
      { minX: -15.4, maxX: -10.6, minZ: -11.8, maxZ: -7.2, y: 0.02 },
      { minX: 10.8, maxX: 15.4, minZ: -11.6, maxZ: -6.8, y: 0.02 },
      { minX: -4.2, maxX: 3.6, minZ: -11.4, maxZ: -8.2, y: 0.02 },
    ],
    horizon: "sea",
    river: { minZ: 3.4, maxZ: 16 },
  },
  "loc-rivervale-priory": {
    interior: false,
    water: true,
    waterY: -1.05,
    land: { minX: -14.5, maxX: 14.5, minZ: -12.2, maxZ: 6.6, y: 0 },
    backdrop: "river",
    groundTexture: "grass",
    pathTexture: "cobble",
    paths: [
      { minX: -1.7, maxX: 1.7, minZ: -8.4, maxZ: 6.2, y: 0.03 },
      { minX: -10.4, maxX: 10.4, minZ: -1.5, maxZ: 1.6, y: 0.03 },
    ],
    patches: [
      { minX: -13.8, maxX: -8.2, minZ: 2.4, maxZ: 6.2, y: 0.02 },
      { minX: 8.4, maxX: 13.8, minZ: 2.2, maxZ: 6.2, y: 0.02 },
      { minX: -6.4, maxX: -2.2, minZ: -4.6, maxZ: -1.8, y: 0.02 },
      { minX: 2.2, maxX: 6.4, minZ: -4.6, maxZ: -1.8, y: 0.02 },
    ],
    horizon: "sea",
    river: { minZ: 6.6, maxZ: 12.6 },
  },
  "loc-ysras-cove": {
    interior: false,
    water: true,
    waterY: -0.62,
    land: { minX: -11.2, maxX: 11.2, minZ: -8.4, maxZ: 4.6, y: 0 },
    backdrop: "sea",
    groundTexture: "dirt",
    pathTexture: "dirt",
    path: { minX: -8.6, maxX: 7.4, minZ: -1.4, maxZ: 2.2, y: 0.03 },
    patches: [
      { minX: -10.6, maxX: -5.8, minZ: 1.6, maxZ: 4.2, y: 0.02 },
      { minX: 5.6, maxX: 10.6, minZ: 1.4, maxZ: 4.2, y: 0.02 },
      { minX: -3.4, maxX: 3.2, minZ: -7.8, maxZ: -4.6, y: 0.02 },
    ],
    horizon: "sea",
  },
  "loc-nerissa-reef-shrine": {
    interior: false,
    water: true,
    waterY: -0.58,
    land: { minX: -12, maxX: 12, minZ: -8.8, maxZ: 5.2, y: 0 },
    backdrop: "sea",
    groundTexture: "dirt",
    pathTexture: "stone",
    path: { minX: -1.8, maxX: 1.8, minZ: -5.6, maxZ: 4.6, y: 0.03 },
    patches: [
      { minX: -11.4, maxX: -6.2, minZ: 1.8, maxZ: 4.8, y: 0.02 },
      { minX: 6.4, maxX: 11.4, minZ: -2.2, maxZ: 2.4, y: 0.02 },
      { minX: -4.6, maxX: -2.2, minZ: -8.2, maxZ: -5.4, y: 0.02 },
    ],
    horizon: "sea",
  },
  "loc-harbor-vaults": {
    interior: true,
    water: true,
    waterY: -0.48,
    land: { minX: -8.4, maxX: 4.35, minZ: -6.4, maxZ: 6.4, y: 0 },
    backdrop: "interior",
    groundTexture: "stone",
    pathTexture: "stone",
    path: { minX: -6.6, maxX: 3.6, minZ: -1.4, maxZ: 1.5, y: 0.03 },
    canal: { minX: 4.35, maxX: 7.55, minZ: -6.2, maxZ: 6.2, y: -0.48 },
    horizon: "none",
  },
  "loc-tarnished-flagon": {
    interior: true,
    water: false,
    waterY: 0,
    land: { minX: -9, maxX: 9, minZ: -7, maxZ: 7, y: 0 },
    backdrop: "town",
    groundTexture: "planks",
    pathTexture: "planks",
    horizon: "land",
  },
  "loc-cider-cellar": {
    interior: true,
    water: false,
    waterY: 0,
    land: { minX: -9, maxX: 9, minZ: -7, maxZ: 7, y: 0 },
    backdrop: "interior",
    groundTexture: "stone",
    pathTexture: "stone",
    horizon: "land",
  },
  "loc-hesk-orchard": {
    interior: false,
    water: true,
    waterY: -0.95,
    land: { minX: -16, maxX: 16, minZ: -10.4, maxZ: 4.6, y: 0 },
    backdrop: "river",
    groundTexture: "grass",
    pathTexture: "dirt",
    path: { minX: -2.1, maxX: 2.1, minZ: -8.6, maxZ: 4.2, y: 0.03 },
    patches: [
      { minX: -15.2, maxX: -10.4, minZ: 2.6, maxZ: 4.4, y: 0.02 },
      { minX: 10.6, maxX: 15.2, minZ: -9.6, maxZ: -6.2, y: 0.02 },
    ],
    horizon: "sea",
    river: { minZ: 4.6, maxZ: 8.8 },
  },
  "loc-moonpetal-grove": {
    interior: false,
    water: true,
    waterY: -1.05,
    land: { minX: -13.2, maxX: 13.2, minZ: -9.4, maxZ: 6.4, y: 0 },
    backdrop: "town",
    groundTexture: "grass",
    pathTexture: "dirt",
    path: { minX: -11.4, maxX: 11.4, minZ: -1.3, maxZ: 1.4, y: 0.03 },
    patches: [
      { minX: -12.4, maxX: -7.2, minZ: 3.6, maxZ: 6.2, y: 0.02 },
      { minX: 6.8, maxX: 12.4, minZ: -8.6, maxZ: -4.8, y: 0.02 },
    ],
    horizon: "sea",
    river: { minZ: 6.4, maxZ: 10.6 },
  },
  "loc-moon-garden": {
    interior: false,
    water: false,
    waterY: -0.8,
    land: { minX: -15, maxX: 15, minZ: -10, maxZ: 9.2, y: 0 },
    backdrop: "town",
    groundTexture: "grass",
    pathTexture: "cobble",
    paths: [
      { minX: -13.6, maxX: 13.6, minZ: -1.5, maxZ: 1.6, y: 0.03 },
      { minX: -1.4, maxX: 1.4, minZ: -8.4, maxZ: 7.6, y: 0.03 },
    ],
    patches: [
      { minX: -14.2, maxX: -9.4, minZ: 5.4, maxZ: 8.6, y: 0.02 },
      { minX: 9.2, maxX: 14.2, minZ: -9.2, maxZ: -5.6, y: 0.02 },
    ],
    horizon: "land",
  },
}

export function sceneryFor(level: LevelDef): LevelScenery {
  const known = SCENERY[level.locationId]
  if (known) return known
  const interior = level.ground.material === "wood" || level.ground.material === "tile"
  const [width, depth] = level.ground.size
  return {
    interior,
    water: !interior,
    waterY: level.spawn[1] - 0.8,
    land: { minX: -width / 2, maxX: width / 2, minZ: -depth / 2, maxZ: depth / 2, y: level.spawn[1] },
    backdrop: interior ? "interior" : "town",
    groundTexture: interior ? "planks" : "dirt",
    pathTexture: interior ? "planks" : "cobble",
    horizon: interior ? "none" : "land",
  }
}

export function banksFor(level: LevelDef): LandRect[] {
  const scenery = sceneryFor(level)
  return scenery.banks ?? [scenery.land]
}

export async function loadTerrainTextures(): Promise<Record<keyof typeof TEXTURE_URLS, THREE.Texture>> {
  const loader = new THREE.TextureLoader()
  const entries = await Promise.all(
    (Object.entries(TEXTURE_URLS) as Array<[keyof typeof TEXTURE_URLS, string]>).map(async ([key, url]) => {
      const texture = await loader.loadAsync(url)
      texture.wrapS = THREE.RepeatWrapping
      texture.wrapT = THREE.RepeatWrapping
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      return [key, texture] as const
    }),
  )
  return Object.fromEntries(entries) as Record<keyof typeof TEXTURE_URLS, THREE.Texture>
}

function paintVertexColors(geometry: THREE.BufferGeometry, warm: THREE.Color, cool: THREE.Color) {
  const position = geometry.getAttribute("position")
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const n = 0.5 + 0.5 * Math.sin(x * 0.31 + z * 0.17) * Math.cos(z * 0.23 - x * 0.13)
    const color = warm.clone().lerp(cool, n * 0.35)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
}

function tiledPlane(width: number, depth: number, repeat: number): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, depth, Math.max(8, Math.round(width)), Math.max(8, Math.round(depth)))
  const uv = geometry.getAttribute("uv")
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * repeat, uv.getY(i) * repeat * (depth / Math.max(width, 0.001)))
  }
  uv.needsUpdate = true
  return geometry
}

function terrainMaterial(
  map: THREE.Texture,
  tint: string,
  vertexColors: boolean,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    vertexColors,
    roughness: 0.92,
    metalness: 0.02,
    color: tint,
  })
}

const WATER_VERT = `
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec3 pos = position;
  float wx = pos.x;
  float wz = pos.y;
  float wave = sin(wx * 0.11 + wz * 0.07 + uTime * 0.7) * 0.13 + sin(wz * 0.16 - wx * 0.05 - uTime * 0.55) * 0.09 + sin((wx - wz) * 0.27 + uTime * 1.05) * 0.045;
  float dx = cos(wx * 0.11 + wz * 0.07 + uTime * 0.7) * 0.11 * 0.13 + cos(wz * 0.16 - wx * 0.05 - uTime * 0.55) * -0.05 * 0.09 + cos((wx - wz) * 0.27 + uTime * 1.05) * 0.27 * 0.045;
  float dz = cos(wx * 0.11 + wz * 0.07 + uTime * 0.7) * 0.07 * 0.13 + cos(wz * 0.16 - wx * 0.05 - uTime * 0.55) * 0.16 * 0.09 + cos((wx - wz) * 0.27 + uTime * 1.05) * -0.27 * 0.045;
  pos.z += wave;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  vec3 localNormal = normalize(vec3(-dx, -dz, 1.0));
  vNormalW = normalize(mat3(modelMatrix) * localNormal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const WATER_FRAG = `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uFoam;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec4 uLand;
uniform vec4 uLandB;
varying vec3 vWorld;
varying vec3 vNormalW;

float shoreDist(vec4 land) {
  float dx = max(land.x - vWorld.x, vWorld.x - land.y);
  float dz = max(land.z - vWorld.z, vWorld.z - land.w);
  return max(dx, dz);
}

void main() {
  float wave = sin(vWorld.x * 0.42 + uTime * 1.15) * 0.5 + sin(vWorld.z * 0.33 - uTime * 0.86) * 0.5;
  float ripple = sin(vWorld.x * 1.7 + vWorld.z * 1.3 + uTime * 1.8) * 0.5 + 0.5;
  vec3 normal = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.6);
  float shallowMix = 0.42 + wave * 0.16 + ripple * 0.08;
  vec3 water = mix(uDeep, uShallow, clamp(shallowMix, 0.0, 1.0));
  vec3 reflected = mix(uHorizon, uSky, clamp(viewDir.y * 0.65 + 0.25, 0.0, 1.0));
  vec3 color = mix(water, reflected, 0.18 + fresnel * 0.55);
  float outside = min(shoreDist(uLand), shoreDist(uLandB));
  float shore = 1.0 - smoothstep(0.04, 0.95, outside);
  float foamWave = 0.55 + 0.45 * sin(vWorld.x * 2.4 + vWorld.z * 1.8 + uTime * 1.7);
  float foam = shore * foamWave * step(0.0, outside);
  color = mix(color, uFoam, clamp(foam * 0.55, 0.0, 0.48));
  vec3 halfDir = normalize(viewDir + normalize(vec3(0.28, 0.86, 0.18)));
  float spec = pow(max(dot(normal, halfDir), 0.0), 90.0);
  color += vec3(1.0, 0.93, 0.82) * spec * 0.28;
  color += vec3(0.45, 0.62, 0.64) * ripple * 0.035;
  float fogFactor = smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorld));
  color = mix(color, uFogColor, fogFactor);
  gl_FragColor = vec4(color, 0.97);
}
`

function makeWater(
  scenery: LevelScenery,
  banks: LandRect[],
  width: number,
  depth: number,
  centerX = 0,
  centerZ = 0,
): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(width, depth, 96, 96)
  const second = banks[1] ?? banks[0]
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color("#1d5562") },
      uShallow: { value: new THREE.Color("#4f9394") },
      uSky: { value: new THREE.Color("#8eafbc") },
      uHorizon: { value: new THREE.Color("#d2b39a") },
      uFoam: { value: new THREE.Color("#e4eee8") },
      uFogColor: { value: new THREE.Color("#5a6c74") },
      uFogNear: { value: 42 },
      uFogFar: { value: 150 },
      uLand: {
        value: new THREE.Vector4(banks[0].minX, banks[0].maxX, banks[0].minZ, banks[0].maxZ),
      },
      uLandB: {
        value: new THREE.Vector4(second.minX, second.maxX, second.minZ, second.maxZ),
      },
    },
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(centerX, scenery.waterY, centerZ)
  mesh.name = "water"
  mesh.onBeforeRender = (_renderer, scene) => {
    material.uniforms.uTime.value = performance.now() * 0.001
    const fog = scene.fog
    if (fog && "near" in fog) {
      material.uniforms.uFogColor.value.copy(fog.color)
      material.uniforms.uFogNear.value = fog.near
      material.uniforms.uFogFar.value = fog.far
    }
  }
  return mesh
}

function makeSky(interior: boolean): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(interior ? "#1a242c" : "#172433") },
      uMid: { value: new THREE.Color(interior ? "#314450" : "#3a4e5e") },
      uHorizon: { value: new THREE.Color(interior ? "#b88872" : "#b88872") },
      uHaze: { value: new THREE.Color(interior ? "#4a5c64" : "#47606a") },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uHaze;
      varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y, -1.0, 1.0);
        vec3 color = mix(uHaze, uHorizon, smoothstep(-0.08, 0.04, h));
        color = mix(color, uMid, smoothstep(0.05, 0.32, h));
        color = mix(color, uTop, smoothstep(0.34, 0.9, h));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), material)
  sky.name = "sky"
  sky.frustumCulled = false
  return sky
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function makeSilhouetteTexture(kind: BackdropKind): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = 512
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas unavailable for backdrop")
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const sea = kind === "sea"
  ctx.fillStyle = sea ? "#1a3038" : "#1c2c32"
  ctx.beginPath()
  ctx.moveTo(0, 512)
  for (let x = 0; x <= 2048; x += 16) {
    const hill = 268 + Math.sin(x * 0.006) * 16 + Math.sin(x * 0.017) * 8
    ctx.lineTo(x, hill)
  }
  ctx.lineTo(2048, 512)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = sea ? "#243840" : "#22343a"
  ctx.beginPath()
  ctx.moveTo(0, 512)
  for (let x = 0; x <= 2048; x += 12) {
    const hill = 304 + Math.sin(x * 0.011 + 1.4) * 12 + Math.sin(x * 0.029) * 6
    ctx.lineTo(x, hill)
  }
  ctx.lineTo(2048, 512)
  ctx.closePath()
  ctx.fill()

  if (sea) {
    for (let i = 0; i < 9; i++) {
      const x = 80 + i * 220 + hash(i + 3) * 40
      const w = 90 + hash(i + 8) * 70
      const h = 28 + hash(i + 11) * 22
      ctx.fillStyle = "#1b3138"
      ctx.beginPath()
      ctx.moveTo(x, 348)
      ctx.lineTo(x + w * 0.2, 348 - h)
      ctx.lineTo(x + w * 0.72, 348 - h * 0.72)
      ctx.lineTo(x + w, 348)
      ctx.closePath()
      ctx.fill()
    }
  } else {
    for (let i = 0; i < 46; i++) {
      const x = 18 + i * 44 + hash(i) * 10
      const w = 26 + hash(i + 2) * 28
      const h = 36 + hash(i + 5) * 52
      const base = 348
      ctx.fillStyle = i % 3 === 0 ? "#243840" : "#2c444c"
      ctx.fillRect(x, base - h, w, h)
      ctx.beginPath()
      ctx.moveTo(x - 3, base - h)
      ctx.lineTo(x + w * 0.5, base - h - 14 - hash(i + 9) * 12)
      ctx.lineTo(x + w + 3, base - h)
      ctx.closePath()
      ctx.fill()
      if (hash(i + 14) > 0.62) {
        const tw = 11 + hash(i + 4) * 7
        const th = h + 26 + hash(i + 7) * 22
        ctx.fillRect(x + w * 0.35, base - th, tw, th)
        ctx.beginPath()
        ctx.moveTo(x + w * 0.35 - 2, base - th)
        ctx.lineTo(x + w * 0.35 + tw * 0.5, base - th - 16)
        ctx.lineTo(x + w * 0.35 + tw + 2, base - th)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = "#d7a56a"
      if (hash(i + 21) > 0.35) ctx.fillRect(x + 6, base - h + 10, 3, 4)
      if (hash(i + 22) > 0.45) ctx.fillRect(x + w - 10, base - h + 16, 3, 4)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

function makeBackdrop(kind: BackdropKind): THREE.Mesh | null {
  if (kind === "interior") return null
  const texture = makeSilhouetteTexture(kind)
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    fog: true,
    side: THREE.BackSide,
  })
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(148, 148, 44, 64, 1, true), material)
  mesh.position.y = 6
  mesh.name = "backdrop"
  mesh.castShadow = false
  mesh.receiveShadow = false
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return mesh
}

function addLandMesh(
  group: THREE.Group,
  bank: LandRect,
  texture: THREE.Texture,
  name: string,
  tint: string,
) {
  const landW = bank.maxX - bank.minX
  const landD = bank.maxZ - bank.minZ
  const groundGeo = tiledPlane(landW, landD, Math.max(5, landW / 2.4))
  paintVertexColors(groundGeo, new THREE.Color("#f2ebe3"), new THREE.Color("#c9d0c4"))
  const ground = new THREE.Mesh(groundGeo, terrainMaterial(texture, tint, true))
  ground.rotation.x = -Math.PI / 2
  ground.position.set((bank.minX + bank.maxX) / 2, bank.y, (bank.minZ + bank.maxZ) / 2)
  ground.receiveShadow = true
  ground.name = name
  group.add(ground)
  return { landW, landD, ground }
}

function addMergedRects(
  group: THREE.Group,
  rects: LandRect[],
  texture: THREE.Texture,
  name: string,
  tint: string,
) {
  if (rects.length === 0) return
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (const rect of rects) {
    const w = rect.maxX - rect.minX
    const d = rect.maxZ - rect.minZ
    const geo = tiledPlane(w, d, Math.max(2, w / 2.2))
    geo.rotateX(-Math.PI / 2)
    geo.translate((rect.minX + rect.maxX) / 2, rect.y, (rect.minZ + rect.maxZ) / 2)
    const base = positions.length / 3
    const pos = geo.getAttribute("position")
    const nrm = geo.getAttribute("normal")
    const uv = geo.getAttribute("uv")
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i))
      normals.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i))
      uvs.push(uv.getX(i), uv.getY(i))
    }
    const index = geo.getIndex()
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(base + index.getX(i))
    }
    geo.dispose()
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  const mesh = new THREE.Mesh(geometry, terrainMaterial(texture, tint, false))
  mesh.receiveShadow = true
  mesh.name = name
  group.add(mesh)
}

function smoothStep(min: number, max: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)))
  return t * t * (3 - 2 * t)
}

function samples(min: number, max: number, step: number, extra: number[] = []): number[] {
  const count = Math.max(1, Math.ceil((max - min) / step))
  const values = new Set(Array.from({ length: count + 1 }, (_, i) => min + ((max - min) * i) / count))
  for (const value of extra) if (value >= min && value <= max) values.add(value)
  return [...values].sort((a, b) => a - b)
}

function addRiverSurroundings(
  level: LevelDef,
  scenery: LevelScenery,
  group: THREE.Group,
  grass: THREE.Texture,
) {
  const river = scenery.river
  if (!river) return
  const banks = banksFor(level)
  const north = banks[0]
  const south = banks[1]
  const extent = 155
  const positions: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const green = new THREE.Color("#dce5cf")
  const dark = new THREE.Color("#b5c5a8")
  const soil = new THREE.Color("#a99b78")

  // Keep the original waterfront intact and bend only the distant southern bank.
  const farBank = (x: number) => {
    const outside = Math.max(north.minX - x, x - north.maxX, 0)
    return river.maxZ + smoothStep(0, 14, outside) * (1.6 + 1.4 * Math.sin(x * 0.085))
  }
  const distanceToPlay = (x: number, z: number) => Math.min(...banks.map((bank) =>
    Math.hypot(Math.max(bank.minX - x, 0, x - bank.maxX), Math.max(bank.minZ - z, 0, z - bank.maxZ)),
  ))
  const landHeight = (x: number, z: number) => {
    const distance = distanceToPlay(x, z)
    const noise = 0.5 + 0.3 * Math.sin(x * 0.065 + z * 0.04) + 0.2 * Math.cos(z * 0.09 - x * 0.035)
    const riverDistance = z <= river.minZ ? river.minZ - z : Math.max(0, z - farBank(x))
    const height = z > river.minZ ? 0.45 : 3.2
    return -0.025 + smoothStep(1, 24, distance) * smoothStep(1, 12, riverDistance) * height * (0.35 + noise)
  }

  // Split at the authored banks so no new surface covers the existing playable ground.
  const xs = [...new Set([
    ...samples(-extent, -65, 5),
    ...samples(-65, 65, 1.5),
    ...samples(65, extent, 5),
    ...banks.flatMap((bank) => [bank.minX, bank.maxX]),
  ])].sort((a, b) => a - b)

  type Strip = {
    z: (x: number, t: number) => number
    rows: number[]
  }

  const fixed = (min: number, max: number, step: number): Strip => ({
    z: (_x, t) => min + (max - min) * t,
    rows: samples(0, 1, step / (max - min)),
  })

  const strips: Strip[] = [fixed(-extent, north.minZ, 2)]
  strips.push({
    z: (_x, t) => north.minZ + (river.minZ - north.minZ) * t,
    rows: samples(0, 1, 0.1),
  })
  // Northern bank slopes down into the river.
  strips.push({
    z: (_x, t) => river.minZ + 1.3 * t,
    rows: [0, 0.5, 1],
  })
  // Southern slope rises from beneath the water to the opposite bank.
  strips.push({
    z: (x, t) => farBank(x) - 1.3 + 1.3 * t,
    rows: [0, 0.5, 1],
  })
  if (south) {
    strips.push({ z: (x, t) => farBank(x) + (south.maxZ - farBank(x)) * t, rows: samples(0, 1, 0.1) })
    strips.push(fixed(south.maxZ, extent, 2.5))
  } else {
    strips.push({ z: (x, t) => farBank(x) + 20 * t, rows: samples(0, 1, 0.05) })
    strips.push({ z: (x, t) => farBank(x) + 20 + (extent - farBank(x) - 20) * t, rows: samples(0, 1, 0.025) })
  }

  for (const [stripIndex, strip] of strips.entries()) {
    const base = positions.length / 3
    for (const t of strip.rows) {
      for (const x of xs) {
        const z = strip.z(x, t)
        let y = landHeight(x, z)
        let shore = 1
        if (stripIndex === 2) shore = 1 - t
        if (stripIndex === 3) shore = t
        y = scenery.waterY - 0.65 + (y - (scenery.waterY - 0.65)) * shore
        positions.push(x, y, z)
        uvs.push(x / 4, z / 4)
        const variation = 0.5 + 0.5 * Math.sin(x * 0.17 + z * 0.11)
        const color = green.clone().lerp(dark, variation * 0.5).lerp(soil, (1 - shore) * 0.8)
        colors.push(color.r, color.g, color.b)
      }
    }
    for (let row = 0; row < strip.rows.length - 1; row++) {
      for (let col = 0; col < xs.length - 1; col++) {
        const a = base + row * xs.length + col
        const b = a + 1
        const c = a + xs.length
        const d = c + 1
        const cx = (xs[col] + xs[col + 1]) / 2
        const cz = (positions[a * 3 + 2] + positions[b * 3 + 2] + positions[c * 3 + 2] + positions[d * 3 + 2]) / 4
        if (banks.some((bank) => cx > bank.minX && cx < bank.maxX && cz > bank.minZ && cz < bank.maxZ)) continue
        // Preserve the original waterfront, including its docks, boats and rocks.
        if (stripIndex === 2 && cx > north.minX && cx < north.maxX) continue
        if (stripIndex === 3 && south && cx > south.minX && cx < south.maxX) continue
        indices.push(a, c, b, b, c, d)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const terrain = new THREE.Mesh(geometry, terrainMaterial(grass, "#c5d0b8", true))
  terrain.name = "horizon-land"
  terrain.userData.riverSurroundings = true
  terrain.receiveShadow = true
  terrain.raycast = () => {}
  group.add(terrain)

  // Low-poly distant trees, combined into one decorative mesh.
  const treePositions: number[] = []
  const treeNormals: number[] = []
  const treeColors: number[] = []
  let seed = 17
  for (const char of level.locationId) seed = (seed * 31 + char.charCodeAt(0)) >>> 0
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const addTreePart = (part: THREE.BufferGeometry, color: string, x: number, y: number, z: number) => {
    const flat = part.index ? part.toNonIndexed() : part
    const pos = flat.getAttribute("position")
    const normal = flat.getAttribute("normal")
    const tint = new THREE.Color(color)
    for (let i = 0; i < pos.count; i++) {
      treePositions.push(pos.getX(i) + x, pos.getY(i) + y, pos.getZ(i) + z)
      treeNormals.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      treeColors.push(tint.r, tint.g, tint.b)
    }
    if (flat !== part) flat.dispose()
    part.dispose()
  }

  for (let i = 0; i < 76; i++) {
    const x = -70 + random() * 140
    let z: number
    if (i < 48) z = north.minZ - 3 - random() * 42
    else if (i < 64) z = north.minZ + random() * (river.minZ - north.minZ)
    else z = farBank(x) + 3 + random() * 3
    let px = x
    if (i >= 48 && i < 64) px = i % 2 === 0 ? north.minX - 5 - random() * 30 : north.maxX + 5 + random() * 30
    // Leave the foreground open for the default camera.
    if (i >= 64) {
      if (south) z = south.maxZ + 8 + random() * 8
      else z = farBank(px) + 9 + random() * 10
      // Only put opposite-bank trees to the sides.
      px = i % 2 === 0 ? north.minX - 8 - random() * 30 : north.maxX + 8 + random() * 30
    }
    const size = 0.8 + random() * 0.8
    const y = landHeight(px, z)
    addTreePart(new THREE.CylinderGeometry(0.18 * size, 0.28 * size, 1.8 * size, 5), "#6d543d", px, y + 0.8 * size, z)
    const foliage = ["#355f43", "#426b45", "#2e5543", "#52734a"][i % 4]
    addTreePart(new THREE.ConeGeometry(1.45 * size, 3.3 * size, 7), foliage, px, y + 2.65 * size, z)
    addTreePart(new THREE.ConeGeometry(1.05 * size, 2.6 * size, 7), foliage, px, y + 3.8 * size, z)
  }
  const treesGeometry = new THREE.BufferGeometry()
  treesGeometry.setAttribute("position", new THREE.Float32BufferAttribute(treePositions, 3))
  treesGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(treeNormals, 3))
  treesGeometry.setAttribute("color", new THREE.Float32BufferAttribute(treeColors, 3))
  treesGeometry.computeBoundingSphere()
  const trees = new THREE.Mesh(treesGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }))
  trees.name = "horizon-land"
  trees.userData.riverSurroundings = true
  trees.receiveShadow = true
  trees.raycast = () => {}
  group.add(trees)
}

export function addEnvironment(
  level: LevelDef,
  group: THREE.Group,
  textures: Record<keyof typeof TEXTURE_URLS, THREE.Texture>,
) {
  const scenery = sceneryFor(level)
  const banks = banksFor(level)
  group.add(makeSky(scenery.interior))
  if (scenery.river) addRiverSurroundings(level, scenery, group, textures.grass)

  if (scenery.horizon === "land") {
    const horizonGeo = tiledPlane(210, 210, 18)
    paintVertexColors(horizonGeo, new THREE.Color("#d8cfc0"), new THREE.Color("#9aab96"))
    const horizon = new THREE.Mesh(horizonGeo, terrainMaterial(textures.grass, scenery.interior ? "#8f9a86" : "#c5d0b4", true))
    horizon.rotation.x = -Math.PI / 2
    horizon.position.y = scenery.interior ? -0.12 : -0.08
    horizon.receiveShadow = true
    horizon.name = "horizon-land"
    group.add(horizon)
  }

  for (const [index, bank] of banks.entries()) {
    const tint = scenery.interior ? "#cfc8be" : scenery.groundTexture === "grass" ? "#c5d0b8" : "#e7e0d6"
    const { landW, landD, ground } = addLandMesh(
      group,
      bank,
      textures[scenery.groundTexture],
      index === 0 ? "ground" : "ground-far-bank",
      tint,
    )

    if (!scenery.interior) {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(landW + 0.35, 0.28, landD + 0.28),
        terrainMaterial(textures.stone, "#d8cfc4", false),
      )
      rim.position.set(ground.position.x, bank.y - 0.24, ground.position.z)
      rim.receiveShadow = true
      rim.name = "stone-edge"
      group.add(rim)
    }
  }

  const pathRects = [...(scenery.path ? [scenery.path] : []), ...(scenery.paths ?? [])]
  if (pathRects.length > 0) {
    addMergedRects(group, pathRects, textures[scenery.pathTexture], "path", "#efe8de")
  }
  if (scenery.patches) {
    addMergedRects(group, scenery.patches, textures.grass, "grass-patches", "#c9d6b8")
  }

  if (scenery.canal) {
    const canal = scenery.canal
    group.add(
      makeWater(
        scenery,
        banks,
        canal.maxX - canal.minX,
        canal.maxZ - canal.minZ,
        (canal.minX + canal.maxX) / 2,
        (canal.minZ + canal.maxZ) / 2,
      ),
    )
  } else if (scenery.water) {
    group.add(makeWater(scenery, banks, 280, 280))
  }

  if (scenery.interior) {
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(scenery.land.maxX - scenery.land.minX + 1.5, scenery.land.maxZ - scenery.land.minZ + 1.5),
      new THREE.MeshStandardMaterial({ color: "#3a322e", roughness: 1 }),
    )
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.y = 4.15
    ceiling.name = "ceiling"
    group.add(ceiling)
  }

  const backdrop = scenery.interior ? null : makeBackdrop(scenery.backdrop)
  if (backdrop) group.add(backdrop)
}

export function environmentDrawCalls(level: LevelDef): number {
  const scenery = sceneryFor(level)
  const banks = banksFor(level).length
  let calls = 1 + banks // sky + ground banks
  if (scenery.river) calls += 2 // decorative riverbanks and distant trees
  if (scenery.horizon === "land") calls += 1
  if (!scenery.interior) calls += banks // stone edges
  if (scenery.path || (scenery.paths && scenery.paths.length > 0)) calls += 1
  if (scenery.patches && scenery.patches.length > 0) calls += 1
  if (scenery.water || scenery.canal) calls += 1
  if (scenery.interior) calls += 1
  if (!scenery.interior && scenery.backdrop !== "interior") calls += 1
  return calls
}
