"use client"

import { useMemo } from "react"
import { ContactShadows, MeshReflectorMaterial } from "@react-three/drei"
import * as THREE from "three"
import type { LevelDef, Weather } from "@/lib/world3d/types"
import { GREYBOX } from "@/lib/world3d/core/greybox"
import { groundSheen } from "@/lib/world3d/core/lighting"
import type { QualityProfile } from "@/lib/world3d/core/quality"
import {
  makeCobbleTexture,
  makePlasterTexture,
  makeRoofTexture,
  makeWaterTexture,
  makeWoodTexture,
} from "@/components/world3d/textures"

function PropMesh({
  modelId,
  wet,
  wood,
  plaster,
  roof,
}: {
  modelId: string
  wet: number
  wood: THREE.Texture
  plaster: THREE.Texture
  roof: THREE.Texture
}) {
  const sheen = groundSheen(wet)
  switch (modelId) {
    case GREYBOX.crate:
      return (
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshStandardMaterial map={wood} color="#c4a070" roughness={0.78 - wet * 0.3} metalness={0.04} />
        </mesh>
      )
    case GREYBOX.barrel:
      return (
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.36, 0.85, 12]} />
          <meshStandardMaterial map={wood} color="#8a5a32" roughness={0.7} />
        </mesh>
      )
    case GREYBOX.lantern:
      return (
        <group>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 2.3, 8]} />
            <meshStandardMaterial color="#2a2420" roughness={0.55} metalness={0.4} />
          </mesh>
          <mesh position={[0, 2.38, 0]}>
            <boxGeometry args={[0.28, 0.38, 0.28]} />
            <meshStandardMaterial
              color="#ffcc88"
              emissive="#ff9a3a"
              emissiveIntensity={1.8}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 2.62, 0]}>
            <coneGeometry args={[0.22, 0.16, 8]} />
            <meshStandardMaterial color="#1a1614" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      )
    case GREYBOX.bollard:
      return (
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.76, 10]} />
          <meshStandardMaterial color="#3a342c" roughness={0.6} metalness={0.25} />
        </mesh>
      )
    case GREYBOX.rope:
      return (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} castShadow>
          <torusGeometry args={[0.28, 0.08, 8, 16]} />
          <meshStandardMaterial color="#b89a62" roughness={0.85} />
        </mesh>
      )
    case GREYBOX.warehouse:
      return (
        <group>
          <mesh position={[0, 2.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[9, 4.2, 6.2]} />
            <meshStandardMaterial map={plaster} color="#d8c8ae" roughness={0.82} />
          </mesh>
          <mesh position={[0, 4.7, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[6.6, 1.8, 4]} />
            <meshStandardMaterial map={roof} color="#6a3840" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.3, 3.15]}>
            <boxGeometry args={[1.5, 2.4, 0.12]} />
            <meshStandardMaterial color="#3a2418" roughness={0.6} />
          </mesh>
        </group>
      )
    case GREYBOX.stall:
      return (
        <group>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[3, 1.1, 2.1]} />
            <meshStandardMaterial map={wood} color="#8a5a32" roughness={0.75} />
          </mesh>
          <mesh position={[0, 2.15, 0]} castShadow>
            <boxGeometry args={[3.3, 0.08, 2.4]} />
            <meshStandardMaterial color="#8e3450" roughness={0.65} />
          </mesh>
          <mesh position={[-1.4, 1.35, 0.9]}>
            <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
            <meshStandardMaterial color="#3a2a20" />
          </mesh>
          <mesh position={[1.4, 1.35, 0.9]}>
            <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
            <meshStandardMaterial color="#3a2a20" />
          </mesh>
        </group>
      )
    case GREYBOX.pier:
      return (
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[4.2, 0.16, 9.5]} />
          <meshStandardMaterial map={wood} color="#9a6840" roughness={sheen.roughness} metalness={sheen.metalness} />
        </mesh>
      )
    case GREYBOX.ferry:
      return (
        <group>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[3.2, 0.7, 8.2]} />
            <meshStandardMaterial map={wood} color="#5a3a28" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.15, -1.4]} castShadow>
            <boxGeometry args={[2.2, 1.3, 2.4]} />
            <meshStandardMaterial map={plaster} color="#c8b89a" />
          </mesh>
          <mesh position={[0, 2.4, 0.6]}>
            <cylinderGeometry args={[0.06, 0.08, 3.2, 8]} />
            <meshStandardMaterial color="#2a2420" />
          </mesh>
        </group>
      )
    case GREYBOX.register:
      return (
        <group>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.7, 1.1, 0.45]} />
            <meshStandardMaterial map={wood} color="#6a4328" />
          </mesh>
          <mesh position={[0, 1.18, 0.05]} rotation={[-0.4, 0, 0]}>
            <boxGeometry args={[0.55, 0.04, 0.4]} />
            <meshStandardMaterial color="#e8d8b0" emissive="#c4a060" emissiveIntensity={0.15} />
          </mesh>
        </group>
      )
    case GREYBOX.bead:
      return (
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#d8f0ea" emissive="#7fd1c8" emissiveIntensity={0.6} roughness={0.2} />
        </mesh>
      )
    case GREYBOX.door:
      return (
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[1.4, 2.4, 0.18]} />
          <meshStandardMaterial color="#3a2418" roughness={0.55} />
        </mesh>
      )
    case GREYBOX.piling:
      return (
        <mesh position={[0, 0.7, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 1.8, 8]} />
          <meshStandardMaterial map={wood} color="#4a3220" roughness={0.8} />
        </mesh>
      )
    case GREYBOX.wall:
      return (
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 2.8, 1]} />
          <meshStandardMaterial map={plaster} />
        </mesh>
      )
    default:
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#8a7a68" roughness={0.7} />
        </mesh>
      )
  }
}

export function GreyboxLevel({
  level,
  weather,
  wetness,
  waterColor,
  profile,
  contactOpacity,
}: {
  level: LevelDef
  weather: Weather
  wetness: number
  waterColor: string
  profile: QualityProfile
  contactOpacity: number
}) {
  const cobble = useMemo(() => makeCobbleTexture(), [])
  const wood = useMemo(() => makeWoodTexture(), [])
  const plaster = useMemo(() => makePlasterTexture(), [])
  const roof = useMemo(() => makeRoofTexture(), [])
  const waterMap = useMemo(() => makeWaterTexture(), [])
  const sheen = groundSheen(wetness)
  const [gw, gd] = level.ground.size

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow userData={{ pick: "ground" }}>
        <planeGeometry args={[gw, gd]} />
        <meshStandardMaterial
          map={cobble}
          color="#b0a090"
          roughness={sheen.roughness}
          metalness={sheen.metalness}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, gd * 0.72]} receiveShadow>
        <planeGeometry args={[gw + 32, 32]} />
        {profile.waterReflect ? (
          <MeshReflectorMaterial
            map={waterMap}
            color={waterColor}
            roughness={weather === "storm" ? 0.18 : 0.28}
            metalness={0.55}
            mirror={0.45}
            blur={[280, 80]}
            resolution={512}
            mixBlur={0.8}
            mixStrength={1.4}
          />
        ) : (
          <meshStandardMaterial
            map={waterMap}
            color={waterColor}
            roughness={0.18 + (weather === "storm" ? 0.1 : 0)}
            metalness={0.55}
            emissive={waterColor}
            emissiveIntensity={0.18}
          />
        )}
      </mesh>

      {level.props.map((prop, i) => (
        <group
          key={`${prop.modelId}-${i}`}
          position={prop.position}
          rotation={[0, prop.rotationY ?? 0, 0]}
          scale={prop.scale ?? 1}
        >
          <PropMesh modelId={prop.modelId} wet={wetness} wood={wood} plaster={plaster} roof={roof} />
        </group>
      ))}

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
        <ContactShadows position={[0, 0.01, 0]} opacity={contactOpacity} scale={36} blur={2.2} far={8} />
      ) : null}
    </group>
  )
}
