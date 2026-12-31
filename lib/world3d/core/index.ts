export type { Pathfinder } from "@/lib/world3d/core/pathfinder"
export { straightLinePathfinder } from "@/lib/world3d/core/pathfinder"
export {
  createNavmesh,
  findPath,
  closestNavPoint,
  getActiveNavmesh,
  createNavmeshPathfinder,
  disposeActiveNavmesh,
  ensureRecast,
} from "@/lib/world3d/core/navmesh"
export type { NavmeshGeometry, NavmeshHandle, NavmeshConfig } from "@/lib/world3d/core/navmesh"
export { navmeshSourcesFromLevel, disposeNavmeshSources } from "@/lib/world3d/core/navmesh-geometry"
export { isGreyboxLevel } from "@/lib/world3d/core/level-kind"
export { lightingPreset, groundSheen } from "@/lib/world3d/core/lighting"
export type { LightingPreset } from "@/lib/world3d/core/lighting"
export {
  QUALITY_PROFILES,
  profileFor,
  resolveQualitySetting,
  stepAutoQuality,
} from "@/lib/world3d/core/quality"
export type { QualityTier, QualitySetting, QualityProfile } from "@/lib/world3d/core/quality"
export {
  createCameraRigState,
  stepCameraFollow,
  cameraWorldPosition,
  orbitCamera,
  zoomCamera,
  ISO_CAMERA_DEFAULTS,
} from "@/lib/world3d/core/camera"
export { resolveArrival, beginApproach, hasArrived } from "@/lib/world3d/core/arrival"
export { interactTargetFromHit, approachPoint, nearestInteractable } from "@/lib/world3d/core/picking"
export { normalizeActorMaterials, normalizeActorMaterial } from "@/lib/world3d/core/actor-materials"
export { registerActorRenderer, getRegisteredActorRenderer } from "@/lib/world3d/core/actor-registry"
export type { ActorRenderer, ActorRenderContext } from "@/lib/world3d/core/actor-registry"
export { GREYBOX } from "@/lib/world3d/core/greybox"
