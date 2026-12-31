"use client"

import { useRef, type ReactNode } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"
import { Actor } from "@/lib/world3d/actors/Actor"
import { MODEL_REGISTRY } from "@/lib/world3d/actors/registry"
import { Nameplate } from "@/components/world3d/nameplate"
import { PlaceholderActor } from "@/components/world3d/placeholder-actor"
import { normalizeActorMaterials } from "@/lib/world3d/core/actor-materials"
import type { ActorRenderContext } from "@/lib/world3d/core/actor-registry"

const ALIASES = new Set([
  "player",
  "knight",
  "fighter",
  "mage",
  "wizard",
  "rogue",
  "ranger",
  "barbarian",
  "nerissa",
  "nerissa-solis",
  "nerissa-tide",
  "cael",
  "cael-maren",
  "kael",
  "kael-thornmantle",
  "thug",
  "skeleton",
])

export function canRenderGltfActor(modelId: string): boolean {
  return Boolean(MODEL_REGISTRY[modelId] || ALIASES.has(modelId))
}

/** E2 glTF actors, posed by E1 locomotion. Local origin so the player group can carry the body. */
export function renderWorldActor(ctx: ActorRenderContext) {
  if (!canRenderGltfActor(ctx.actor.modelId)) {
    return (
      <PlaceholderActor
        actor={{ ...ctx.actor, position: [0, 0, 0], facing: 0 }}
        moving={ctx.moving}
        selected={ctx.selected}
      />
    )
  }
  const spec = {
    ...ctx.actor,
    position: [0, 0, 0] as [number, number, number],
    facing: ctx.actor.facing ?? 0,
    anim: ctx.moving ? ("walk" as const) : (ctx.actor.anim ?? "idle"),
  }
  return (
    <ActorMaterialFix>
      <Actor spec={spec} showNameplate={false} />
      <Nameplate label={ctx.actor.displayName} y={2.45} />
      {ctx.selected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.42, 0.52, 24]} />
          <meshBasicMaterial color="#f2be72" transparent opacity={0.85} />
        </mesh>
      ) : null}
      <mesh visible={false} position={[0, 0.9, 0]} userData={{ pick: "actor", actor: ctx.actor }}>
        <capsuleGeometry args={[0.62, 1.05, 4, 8]} />
        <meshBasicMaterial />
      </mesh>
    </ActorMaterialFix>
  )
}

/** glTF actors load after the first frame, so keep correcting clothing metalness as meshes appear. */
function ActorMaterialFix({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (ref.current) normalizeActorMaterials(ref.current)
  })
  return <group ref={ref}>{children}</group>
}
