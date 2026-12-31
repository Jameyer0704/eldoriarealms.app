export { WorldCanvas, worldCanvasReady } from "@/components/world3d/world-canvas"
export type { WorldCanvasProps } from "@/lib/world3d/types"
export type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"
export {
  createNavmesh,
  findPath,
  registerActorRenderer,
  getRegisteredActorRenderer,
} from "@/lib/world3d/core"
export type { Pathfinder, ActorRenderer, NavmeshHandle } from "@/lib/world3d/core"
