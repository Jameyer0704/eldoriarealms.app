import type { ActorRenderer } from "@/lib/world3d/core/actor-registry"
import type { Pathfinder } from "@/lib/world3d/core/pathfinder"
import type { WorldCanvasProps } from "@/lib/world3d/types"

/** E1 extensions. Optional so the shared WorldCanvasProps contract stays intact. */
export interface WorldCanvasEngineProps extends WorldCanvasProps {
  actorRenderer?: ActorRenderer
  pathfinder?: Pathfinder
  showPerfHud?: boolean
  /** Shift the play camera so actors sit above the Look A story plate. */
  hudSafeFrame?: boolean
}
