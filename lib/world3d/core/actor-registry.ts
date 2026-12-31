import type { ReactNode } from "react"
import type { ActorSpec } from "@/lib/world3d/types"

export interface ActorRenderContext {
  actor: ActorSpec
  moving: boolean
  selected: boolean
}

/** E2 fills this with glTF actors. E1 ships a capsule placeholder. */
export type ActorRenderer = (ctx: ActorRenderContext) => ReactNode

let registered: ActorRenderer | null = null

export function registerActorRenderer(renderer: ActorRenderer | null): void {
  registered = renderer
}

export function getRegisteredActorRenderer(): ActorRenderer | null {
  return registered
}
