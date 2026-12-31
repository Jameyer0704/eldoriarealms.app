"use client"

import { useRef, type ReactNode } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import type { Group } from "three"
import { Actor } from "@/lib/world3d/actors/Actor"
import { Nameplate } from "@/components/world3d/nameplate"
import { normalizeActorMaterials } from "@/lib/world3d/core/actor-materials"
import type { ActorRenderContext } from "@/lib/world3d/core/actor-registry"
import { resolveModelId } from "@/lib/world3d/actors/registry"

export function canRenderGltfActor(modelId: string): boolean {
  return Boolean(resolveModelId(modelId))
}

/** Nearby cast share a camera band, so plates sit at staggered heights. */
function nameplateHeight(id: string, kind: string, phone: boolean): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash + id.charCodeAt(i) * (i + 3)) % 3
  if (kind === "player") return 2.05
  if (kind === "enemy") return phone ? 1.7 : 1.92
  return (phone ? 1.18 : 1.38) + hash * 0.06
}

function WorldNameplate({ id, kind, label }: { id: string; kind: string; label: string }) {
  const phone = useThree((state) => state.size.width <= 640)
  return <Nameplate label={label} y={nameplateHeight(id, kind, phone)} x={phone ? 0.15 : 0} />
}

/** E2 glTF actors, posed by E1 locomotion. Local origin so the player group can carry the body. */
export function renderWorldActor(ctx: ActorRenderContext) {
  const spec = {
    ...ctx.actor,
    modelId: resolveModelId(ctx.actor.modelId),
    position: [0, 0, 0] as [number, number, number],
    facing: ctx.actor.facing ?? 0,
    anim: ctx.moving ? ("walk" as const) : (ctx.actor.anim ?? "idle"),
  }
  return (
    <ActorMaterialFix>
      <Actor spec={spec} showNameplate={false} />
      {ctx.actor.kind === "player" ? null : (
        <WorldNameplate id={ctx.actor.id} kind={ctx.actor.kind} label={ctx.actor.displayName} />
      )}
      {ctx.selected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.42, 0.52, 24]} />
          <meshBasicMaterial color="#f2be72" transparent opacity={0.85} />
        </mesh>
      ) : null}
      <mesh position={[0, 0.95, 0]} userData={{ pick: "actor", actor: ctx.actor }}>
        <capsuleGeometry args={[0.7, 1.2, 4, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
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
