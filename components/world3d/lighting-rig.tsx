"use client"

import { useMemo, useRef, type MutableRefObject } from "react"
import { useFrame, useThree } from "@react-three/fiber"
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
  const scene = useThree((s) => s.scene)

  useFrame(() => {
    applyAuthoredAtmosphere(scene, lighting)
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

function applyAuthoredAtmosphere(scene: THREE.Scene, lighting: LightingPreset) {
  const sky = scene.getObjectByName("sky") as THREE.Mesh | undefined
  const skyMaterial = sky?.material as THREE.ShaderMaterial | undefined
  if (sky && skyMaterial?.uniforms?.uTop) {
    sky.renderOrder = -20
    sky.raycast = () => {}
    skyMaterial.uniforms.uTop.value.set(lighting.skyTop)
    skyMaterial.uniforms.uMid?.value.set(lighting.skyMid)
    skyMaterial.uniforms.uHorizon?.value.set(lighting.skyHorizon)
    skyMaterial.uniforms.uHaze?.value.set(lighting.fogColor)
  }

  const water = scene.getObjectByName("water") as THREE.Mesh | undefined
  const waterMaterial = water?.material as THREE.ShaderMaterial | undefined
  if (water && waterMaterial?.uniforms?.uSky) {
    water.raycast = () => {}
    waterMaterial.uniforms.uSky.value.set(lighting.skyMid)
    waterMaterial.uniforms.uHorizon?.value.set(lighting.skyHorizon)
    waterMaterial.uniforms.uDeep?.value.set(lighting.waterColor)
    waterMaterial.uniforms.uFogColor?.value.set(lighting.fogColor)
    if (waterMaterial.uniforms.uFogNear) waterMaterial.uniforms.uFogNear.value = lighting.fogNear
    if (waterMaterial.uniforms.uFogFar) waterMaterial.uniforms.uFogFar.value = lighting.fogFar
  }

  const horizon = scene.getObjectByName("horizon-land")
  if (horizon) horizon.raycast = () => {}
}
