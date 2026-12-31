import {
  AnimationClip,
  type Object3D,
} from "three"
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js"
import { getModelDef, type ActorModelDef } from "@/lib/world3d/actors/registry"

export interface LoadedActorModel {
  def: ActorModelDef
  scene: Object3D
  clips: AnimationClip[]
}

const gltfCache = new Map<string, Promise<GLTF>>()
let loader: GLTFLoader | null = null

function getLoader(): GLTFLoader {
  if (!loader) {
    loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
  }
  return loader
}

export function loadGltf(url: string): Promise<GLTF> {
  const cached = gltfCache.get(url)
  if (cached) return cached
  const pending = getLoader().loadAsync(url)
  gltfCache.set(url, pending)
  return pending
}

/** Drop XZ root motion so the movement controller owns travel. */
export function stripRootMotion(clip: AnimationClip): AnimationClip {
  const next = clip.clone()
  next.tracks = next.tracks.filter((track) => {
    const dot = track.name.lastIndexOf(".")
    const node = track.name.slice(0, dot)
    const prop = track.name.slice(dot + 1)
    if ((node === "root" || node === "hips" || node === "pelvis") && prop === "position") {
      const values = track.values
      for (let i = 0; i < values.length; i += 3) {
        values[i] = values[0]
        values[i + 2] = values[2]
      }
    }
    return true
  })
  return next
}

export async function loadActorModel(modelId: string): Promise<LoadedActorModel> {
  const def = getModelDef(modelId)
  const [character, ...animGltfs] = await Promise.all([
    loadGltf(def.url),
    ...def.animUrls.map((url) => loadGltf(url)),
  ])
  const clips = animGltfs.flatMap((gltf) => gltf.animations.map(stripRootMotion))
  return { def, scene: character.scene, clips }
}

export function cloneActorScene(scene: Object3D): Object3D {
  return cloneSkinned(scene)
}

export function findClip(clips: AnimationClip[], name: string): AnimationClip | undefined {
  return clips.find((clip) => clip.name === name)
}

export function preloadActorModels(modelIds: string[]): Promise<LoadedActorModel[]> {
  return Promise.all(modelIds.map((id) => loadActorModel(id)))
}

export function clearActorCache() {
  gltfCache.clear()
}
