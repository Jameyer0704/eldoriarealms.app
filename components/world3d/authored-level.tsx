"use client"

import { useEffect, useRef, useState } from "react"
import { ContactShadows } from "@react-three/drei"
import * as THREE from "three"
import type { LevelDef, Vec3, Weather } from "@/lib/world3d/types"
import { buildLevel } from "@/lib/world3d/levels/builder"
import { disposeObject3D } from "@/lib/world3d/levels/dispose"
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
  onBuilt,
}: {
  level: LevelDef
  weather?: Weather
  wetness: number
  profile: QualityProfile
  onLanterns: (positions: Vec3[]) => void
  onBuilt?: () => void
}) {
  const [group, setGroup] = useState<THREE.Group | null>(null)
  const groupRef = useRef<THREE.Group | null>(null)
  const levelRef = useRef(level)
  const onLanternsRef = useRef(onLanterns)
  const onBuiltRef = useRef(onBuilt)
  levelRef.current = level
  onLanternsRef.current = onLanterns
  onBuiltRef.current = onBuilt

  useEffect(() => {
    let cancelled = false
    buildLevel(levelRef.current)
      .then((built) => {
        if (cancelled) {
          disposeObject3D(built.group)
          return
        }
        if (wetness > 0.05) applyWetSheen(built.group, wetness)
        const previous = groupRef.current
        groupRef.current = built.group
        setGroup(built.group)
        if (previous && previous !== built.group) disposeObject3D(previous)
        onLanternsRef.current(built.lanternPositions.map((pos) => [pos.x, pos.y, pos.z] as Vec3))
      })
      .catch(() => {
        if (!cancelled) {
          onLanternsRef.current([])
          onBuiltRef.current?.()
        }
      })
    return () => {
      cancelled = true
    }
  }, [level.locationId, wetness])

  useEffect(() => {
    if (group) onBuiltRef.current?.()
  }, [group])

  useEffect(() => {
    return () => {
      disposeObject3D(groupRef.current)
      groupRef.current = null
    }
  }, [])

  return (
    <group>
      {group ? <primitive object={group} /> : null}
      {level.hotspots.map((hotspot) => (
        <mesh
          key={hotspot.id}
          position={[hotspot.position[0], 0.7, hotspot.position[2]]}
          userData={{ pick: "hotspot", hotspot }}
        >
          <cylinderGeometry args={[hotspot.radius, hotspot.radius, 1.6, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
      {level.exits.map((exit) => (
        <group key={exit.id} position={exit.position}>
          <mesh position={[0, 0.8, 0]} userData={{ pick: "exit", exit }}>
            <cylinderGeometry args={[exit.radius, exit.radius, 1.8, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[0.46, 0.58, 28]} />
            <meshBasicMaterial color="#f2be72" transparent opacity={0.38} />
          </mesh>
        </group>
      ))}
      {profile.contactShadows ? (
        <ContactShadows position={[0, 0.01, 0]} opacity={0.28} scale={40} blur={2.2} far={8} />
      ) : null}
    </group>
  )
}
