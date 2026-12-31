"use client"

import { Billboard, Text } from "@react-three/drei"
import type { ActorKind } from "@/lib/world3d/types"

const KIND_COLOR: Record<ActorKind, string> = {
  player: "#f3e6c4",
  npc: "#f6d48a",
  enemy: "#f0a090",
}

export function Nameplate({
  name,
  kind,
  visible = true,
}: {
  name: string
  kind: ActorKind
  visible?: boolean
}) {
  if (!visible || !name) return null
  return (
    <Billboard position={[0, 2.18, 0]} follow raycast={() => {}}>
      <Text
        raycast={() => {}}
        fontSize={0.13}
        color={KIND_COLOR[kind]}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#140e0a"
        maxWidth={2.8}
        renderOrder={10}
      >
        {name}
      </Text>
    </Billboard>
  )
}
