"use client"

import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing"
import { ToneMappingMode } from "postprocessing"
import type { LightingPreset } from "@/lib/world3d/core/lighting"
import type { QualityProfile } from "@/lib/world3d/core/quality"

export function PostFx({ profile, lighting }: { profile: QualityProfile; lighting: LightingPreset }) {
  if (!profile.bloom && !profile.smaa && !profile.vignette) {
    return (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    )
  }

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {profile.bloom ? (
        <Bloom
          luminanceThreshold={lighting.bloomThreshold}
          luminanceSmoothing={0.22}
          intensity={lighting.bloomIntensity}
          mipmapBlur
          radius={0.7}
        />
      ) : null}
      {profile.smaa ? <SMAA /> : null}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {profile.vignette ? <Vignette offset={0.32} darkness={lighting.vignette} /> : null}
    </EffectComposer>
  )
}
