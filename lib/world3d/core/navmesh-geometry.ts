import * as THREE from "three"
import type { LevelDef } from "@/lib/world3d/types"
import { collisionForProp, pierDeck, walkableDeck, type CollisionBox } from "@/lib/world3d/core/greybox"

function boxMesh(box: CollisionBox): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(box.size[0], box.size[1], box.size[2]))
  mesh.position.set(box.position[0], box.position[1] + box.size[1] / 2, box.position[2])
  mesh.updateMatrixWorld(true)
  return mesh
}

/** Walkable decks plus obstacle volumes derived from a LevelDef. E3 can swap in authored meshes. */
export function navmeshSourcesFromLevel(level: LevelDef): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [boxMesh(walkableDeck(level))]
  const pier = pierDeck(level)
  if (pier) meshes.push(boxMesh(pier))
  for (const prop of level.props) {
    const box = collisionForProp(prop)
    if (box) meshes.push(boxMesh(box))
  }
  return meshes
}

export function disposeMeshes(meshes: THREE.Mesh[]): void {
  for (const mesh of meshes) {
    mesh.geometry.dispose()
  }
}
