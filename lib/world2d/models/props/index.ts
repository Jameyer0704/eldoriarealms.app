/**
 * Animated prop registry. Engine-agnostic: PNG sheets plus animation defs.
 * Slice props reuse the existing Rivervale object sheets. New Blender props follow.
 */

export type PropAnimDef = {
  key: string
  frames: number[]
  frameRate: number
  repeat: number
}

export type PropModel = {
  id: string
  sheetUrl: string
  textureKey: string
  frameWidth: number
  frameHeight: number
  columns: number
  origin: { x: number; y: number }
  displayScale: number
  anims: PropAnimDef[]
}

const ORIGIN = { x: 0.5, y: 1 } as const
const SCALE = 0.5

function prop(
  id: string,
  sheetUrl: string,
  frameWidth: number,
  frameHeight: number,
  columns: number,
  anims: PropAnimDef[],
): PropModel {
  return {
    id,
    sheetUrl,
    textureKey: `prop-${id}`,
    frameWidth,
    frameHeight,
    columns,
    origin: ORIGIN,
    displayScale: SCALE,
    anims,
  }
}

/** Existing painted Rivervale props. Origin bottom-center, display scale 0.5. */
export const PROP_MODELS: readonly PropModel[] = [
  prop("door-wood", "/world/objects/v1/obj-door-wood.png", 64, 64, 4, [
    { key: "prop-door-wood-closed", frames: [0], frameRate: 1, repeat: 0 },
    { key: "prop-door-wood-open", frames: [0, 1, 2, 3], frameRate: 10, repeat: 0 },
    { key: "prop-door-wood-close", frames: [3, 2, 1, 0], frameRate: 10, repeat: 0 },
  ]),
  prop("chest-oak", "/world/objects/v1/obj-chest-oak.png", 64, 64, 4, [
    { key: "prop-chest-oak-closed", frames: [0], frameRate: 1, repeat: 0 },
    { key: "prop-chest-oak-open", frames: [0, 1, 2, 3], frameRate: 8, repeat: 0 },
  ]),
  prop("signpost", "/world/objects/v1/obj-signpost.png", 64, 64, 2, [
    { key: "prop-signpost-idle", frames: [0], frameRate: 1, repeat: 0 },
    { key: "prop-signpost-highlight", frames: [1], frameRate: 1, repeat: 0 },
  ]),
  prop("moored-boat", "/world/objects/v1/obj-moored-boat.png", 128, 64, 4, [
    { key: "prop-moored-boat-bob", frames: [0, 1, 2, 3], frameRate: 3, repeat: -1 },
  ]),
  prop("lantern-post", "/world/objects/v1/obj-lantern-post.png", 64, 128, 4, [
    { key: "prop-lantern-post-burn", frames: [0, 1, 2, 3], frameRate: 6, repeat: -1 },
  ]),
]

const BY_ID = new Map(PROP_MODELS.map((entry) => [entry.id, entry]))

export function listPropModels(): readonly PropModel[] {
  return PROP_MODELS
}

export function getPropModel(id: string): PropModel | undefined {
  return BY_ID.get(id.trim().toLowerCase())
}

export function propSheetUrls(): string[] {
  return PROP_MODELS.map((entry) => entry.sheetUrl)
}
