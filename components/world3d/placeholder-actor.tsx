"use client"

import type { ActorSpec } from "@/lib/world3d/types"
import { Nameplate } from "@/components/world3d/nameplate"

const KIND_COLOR: Record<ActorSpec["kind"], string> = {
  player: "#c45c4a",
  npc: "#3d7a78",
  enemy: "#6a3048",
}

const NPC_TINT: Record<string, string> = {
  "ysra-venn": "#2f7d78",
  "orren-vale": "#c4923a",
  "corwin-tamsell": "#3a4e78",
  "nerissa-tide": "#b85a78",
}

export function PlaceholderActor({
  actor,
  moving,
  selected,
}: {
  actor: ActorSpec
  moving: boolean
  selected: boolean
}) {
  const body = actor.tint?.body ?? NPC_TINT[actor.id] ?? KIND_COLOR[actor.kind]
  const cloak = actor.tint?.cloak ?? (actor.kind === "player" ? "#6a3040" : "#2a2430")
  const scale = actor.scale ?? 1
  const bob = moving ? 0.04 : 0

  return (
    <group position={actor.position} rotation={[0, actor.facing ?? 0, 0]} scale={scale}>
      <mesh position={[0, 0.72 + bob, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.72, 6, 12]} />
        <meshStandardMaterial color={body} roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, 1.42 + bob, 0]} castShadow>
        <sphereGeometry args={[0.22, 16, 12]} />
        <meshStandardMaterial color="#e8c8a8" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.95, -0.12]} rotation={[0.2, 0, 0]} castShadow>
        <coneGeometry args={[0.42, 0.95, 10]} />
        <meshStandardMaterial color={cloak} roughness={0.7} />
      </mesh>
      {selected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.42, 0.52, 24]} />
          <meshBasicMaterial color="#f2be72" transparent opacity={0.85} />
        </mesh>
      ) : null}
      {actor.kind === "player" ? null : <Nameplate label={actor.displayName} />}
      <mesh position={[0, 0.95, 0]} userData={{ pick: "actor", actor }}>
        <capsuleGeometry args={[0.7, 1.2, 4, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
