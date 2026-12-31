import type { Material, Mesh, MeshStandardMaterial, Object3D } from "three"

/**
 * Quaternius clothing materials omit glTF metallicFactor, which defaults to 1.
 * With no environment map those outfits render as black silhouettes.
 * Skin, hair, and eyes already author metalness 0 and are left alone.
 */
export function normalizeActorMaterials(root: Object3D): number {
  let changed = 0
  root.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) {
      if (normalizeActorMaterial(material)) changed += 1
    }
  })
  return changed
}

export function normalizeActorMaterial(material: Material | null | undefined): boolean {
  const std = material as MeshStandardMaterial | null | undefined
  if (!std?.isMeshStandardMaterial) return false
  if (std.metalnessMap) return false
  if (std.metalness < 0.92) return false
  std.metalness = 0.04
  if (std.roughness > 0.92) std.roughness = 0.78
  std.needsUpdate = true
  return true
}
