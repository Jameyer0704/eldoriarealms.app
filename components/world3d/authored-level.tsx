"use client"

import { useEffect, useState } from "react"
import { ContactShadows } from "@react-three/drei"
import * as THREE from "three"
import type { LevelDef, Vec3, Weather } from "@/lib/world3d/types"
import { buildLevel } from "@/lib/world3d/levels/builder"
import { groundSheen } from "@/lib/world3d/core/lighting"
import type { QualityProfile } from "@/lib/world3d/core/quality"

function applyWetSheen(root: THREE.Object3D, wetness: number) {
  const sheen = groundSheen(wetness)
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const next = materials.map((material) => {
      if (!(material instanceof THREE.MeshStandardMaterial)) return material
      const cloned = material.clone()
      cloned.roughness = Math.min(cloned.roughness, sheen.roughness)
      cloned.metalness = Math.max(cloned.metalness, sheen.metalness)
      return cloned
    })
    mesh.material = Array.isArray(mesh.material) ? next : next[0]!
  })
}

export function AuthoredLevel({
  level,
  wetness,
  profile,
  onLanterns,
}: {
  level: LevelDef
  weather?: Weather
  wetness: number
  profile: QualityProfile
  onLanterns: (positions: Vec3[]) => void
}) {
  const [group, setGroup] = useState<THREE.Group | null>(null)

  useEffect(() => {
    let cancelled = false
    setGroup(null)
    buildLevel(level)
      .then((built) => {
        if (cancelled) return
        if (wetness > 0.05) applyWetSheen(built.group, wetness)
        setGroup(built.group)
        onLanterns(built.lanternPositions.map((pos) => [pos.x, pos.y, pos.z] as Vec3))
      })
      .catch(() => {
        if (!cancelled) onLanterns([])
      })
    return () => {
      cancelled = true
    }
  }, [level, onLanterns, wetness])

  return (
    <group>
      {group ? <primitive object={group} /> : null}
      {level.hotspots.map((hotspot) => (
        <mesh
          key={hotspot.id}
          position={[hotspot.position[0], 0.7, hotspot.position[2]]}
          visible={false}
          userData={{ pick: "hotspot", hotspot }}
        >
          <cylinderGeometry args={[hotspot.radius, hotspot.radius, 1.6, 10]} />
          <meshBasicMaterial />
        </mesh>
      ))}
      {level.exits.map((exit) => (
        <group key={exit.id} position={exit.position}>
          <mesh visible={false} position={[0, 0.8, 0]} userData={{ pick: "exit", exit }}>
            <cylinderGeometry args={[exit.radius, exit.radius, 1.8, 10]} />
            <meshBasicMaterial />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[exit.radius * 0.55, exit.radius * 0.72, 20]} />
            <meshBasicMaterial color="#7fd1c8" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}
      {profile.contactShadows ? (
        <ContactShadows position={[0, 0.01, 0]} opacity={0.28} scale={40} blur={2.2} far={8} />
      ) : null}
    </group>
  )
}
