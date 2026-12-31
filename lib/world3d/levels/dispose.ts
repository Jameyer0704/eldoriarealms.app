import * as THREE from "three"

/** Release GPU buffers for a built level group. Cached glTF textures stay in the loader. */
export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const material of materials) {
      material.dispose()
    }
  })
  root.removeFromParent()
  root.clear()
}
