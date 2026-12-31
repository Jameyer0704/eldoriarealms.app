"use client"

import { useMemo, useRef, type MutableRefObject } from "react"
import { useFrame } from "@react-three/fiber"
import { Stars } from "@react-three/drei"
import * as THREE from "three"
import type { LightingPreset } from "@/lib/world3d/core/lighting"
import { nearestLanterns } from "@/lib/world3d/core/greybox"
import type { QualityProfile } from "@/lib/world3d/core/quality"
import type { Vec3 } from "@/lib/world3d/types"

export function LightingRig({
  lighting,
  profile,
  lanterns,
  player,
}: {
  lighting: LightingPreset
  profile: QualityProfile
  lanterns: Vec3[]
  player: MutableRefObject<Vec3>
}) {
  const lights = useRef<THREE.PointLight[]>([])
  const sun = useMemo(() => new THREE.Vector3(...lighting.sunPosition), [lighting.sunPosition])

  useFrame(() => {
    if (!lighting.lanternsOn) {
      for (const light of lights.current) {
        if (light) light.intensity = 0
      }
      return
    }
    const nearest = nearestLanterns(lanterns, player.current, profile.lanternLights)
    for (let i = 0; i < profile.lanternLights; i++) {
      const light = lights.current[i]
      const pos = nearest[i]
      if (!light) continue
      if (!pos) {
        light.intensity = 0
        continue
      }
      light.position.set(pos[0], pos[1], pos[2])
      light.distance = lighting.lanternDistance
      light.decay = lighting.lanternDecay
      light.intensity = lighting.lanternIntensity
    }
  })

  return (
    <>
      <color attach="background" args={[lighting.sky]} />
      <fogExp2 attach="fog" args={[lighting.fogColor, lighting.fogDensity]} />
      <ambientLight color={lighting.ambient} intensity={lighting.ambientIntensity} />
      <hemisphereLight args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]} />
      <directionalLight
        color={lighting.sun}
        intensity={lighting.sunIntensity}
        position={sun}
        castShadow={profile.shadows}
        shadow-mapSize-width={profile.shadowMapSize}
        shadow-mapSize-height={profile.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.00025}
      />
      {Array.from({ length: profile.lanternLights }, (_, i) => (
        <pointLight
          key={i}
          ref={(node) => {
            if (node) lights.current[i] = node
          }}
          color="#ffb45a"
          distance={lighting.lanternDistance}
          decay={lighting.lanternDecay}
          intensity={0}
        />
      ))}
      {lighting.stars ? (
        <Stars radius={80} depth={40} count={profile.starCount} factor={3} fade speed={0.4} />
      ) : null}
    </>
  )
}
