type SceneActorFactory = {
  add?: { sprite?: unknown; displayList?: { add?: unknown } | null } | null
  sys?: {
    displayList?: { add?: unknown } | null
  } | null
}

function asSceneActorFactory(scene: unknown): SceneActorFactory | null {
  if (!scene || typeof scene !== "object") return null
  return scene as SceneActorFactory
}

/**
 * Phaser destroy nulls GameObjectFactory.displayList while the scene object
 * can still receive actor-sync events. Sprite creation then throws
 * "Cannot read properties of null (reading 'add')".
 *
 * Scene.create() runs while status is CREATING, so sys.isActive() is still
 * false. The factory is already live then, and fallback NPCs spawn from create().
 */
export function sceneActorFactoryReady(scene: unknown): boolean {
  const host = asSceneActorFactory(scene)
  if (!host?.add || typeof host.add.sprite !== "function") return false
  if (!host.add.displayList || typeof host.add.displayList.add !== "function") return false
  if (!host.sys?.displayList || typeof host.sys.displayList.add !== "function") return false
  return true
}
