export type { Pathfinder } from "@/lib/world3d/actors/pathfinder"
export {
  resolvePath,
  straightLinePath,
} from "@/lib/world3d/actors/pathfinder"
export {
  ANIM_STATES,
  CROSSFADE_SECONDS,
  HUMANOID_CLIP_MAP,
  SKELETON_CLIP_MAP,
} from "@/lib/world3d/actors/clips"
export { AnimationMachine } from "@/lib/world3d/actors/animation-machine"
export { MovementController } from "@/lib/world3d/actors/movement"
export { IdleLifeController } from "@/lib/world3d/actors/idle-life"
export {
  MODEL_REGISTRY,
  getModelDef,
  listModelIds,
  resolveModelId,
  uniqueCharacterFiles,
} from "@/lib/world3d/actors/registry"
export { loadActorModel, preloadActorModels, cloneActorScene } from "@/lib/world3d/actors/loader"
export { ActorWorldProvider, useActorWorld } from "@/lib/world3d/actors/actor-context"
export { useActorController } from "@/lib/world3d/actors/use-actor-controller"
export type { ActorController } from "@/lib/world3d/actors/use-actor-controller"
export { Actor } from "@/lib/world3d/actors/Actor"
export type { ActorProps } from "@/lib/world3d/actors/Actor"
export { Nameplate } from "@/lib/world3d/actors/nameplate"
