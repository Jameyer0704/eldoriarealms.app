"use client"

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

export function RainParticles({
  count,
  intensity,
  storm,
}: {
  count: number
  intensity: number
  storm: boolean
}) {
  const points = useRef<THREE.Points>(null)
  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 42
      positions[i * 3 + 1] = Math.random() * 18
      positions[i * 3 + 2] = (Math.random() - 0.5) * 36
      velocities[i] = 10 + Math.random() * 8
    }
    return { positions, velocities }
  }, [count])

  useFrame((_, dt) => {
    const geo = points.current?.geometry
    if (!geo) return
    const attr = geo.getAttribute("position") as THREE.BufferAttribute
    const wind = storm ? 4.5 : 1.6
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) - velocities[i]! * dt * (0.7 + intensity)
      let x = attr.getX(i) + wind * dt
      if (y < 0) {
        y = 16 + Math.random() * 3
        x = (Math.random() - 0.5) * 42
        attr.setZ(i, (Math.random() - 0.5) * 36)
      }
      if (x > 22) x = -22
      attr.setX(i, x)
      attr.setY(i, y)
    }
    attr.needsUpdate = true
  })

  if (intensity <= 0) return null

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={storm ? "#9aadc0" : "#c5d4de"}
        size={storm ? 0.07 : 0.05}
        transparent
        opacity={0.55 + intensity * 0.25}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}
