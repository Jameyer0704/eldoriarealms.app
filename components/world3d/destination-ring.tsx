"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import type { Mesh } from "three"
import type { Vec3 } from "@/lib/world3d/types"

export function DestinationRing({ position }: { position: Vec3 | null }) {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current || !position) return
    const pulse = 1 + Math.sin(clock.elapsedTime * 6) * 0.08
    ref.current.scale.setScalar(pulse)
    ref.current.rotation.z = clock.elapsedTime * 0.8
  })
  if (!position) return null
  return (
    <mesh ref={ref} position={[position[0], 0.04, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.28, 0.42, 32]} />
      <meshBasicMaterial color="#f2be72" transparent opacity={0.9} />
    </mesh>
  )
}
