import {
  CHARACTER_LAYER_ORDER,
  type CharacterLayerSlot,
  type CharacterModel,
} from "@/lib/world2d/models/characters/types"

export { CHARACTER_LAYER_ORDER }

export function layerCompositionOrder(model: CharacterModel): CharacterLayerSlot[] {
  const present = new Set<CharacterLayerSlot>()
  present.add("body")
  if (model.hair.style) {
    present.add("hair-back")
    present.add("hair-front")
  }
  for (const layer of model.outfitLayers) present.add(layer.slot)
  for (const layer of model.accessories) present.add(layer.slot)
  return CHARACTER_LAYER_ORDER.filter((slot) => present.has(slot))
}

export type RgbaBuffer = {
  width: number
  height: number
  data: Uint8ClampedArray
}

export function createTransparentBuffer(width: number, height: number): RgbaBuffer {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) }
}

/** Painter's algorithm: later layers overwrite earlier opaque pixels. */
export function composeLayers(layers: readonly RgbaBuffer[]): RgbaBuffer {
  if (layers.length === 0) {
    throw new Error("compose_layers_empty")
  }
  const { width, height } = layers[0]!
  const out = createTransparentBuffer(width, height)
  for (const layer of layers) {
    if (layer.width !== width || layer.height !== height) {
      throw new Error("compose_layers_size_mismatch")
    }
    for (let i = 0; i < layer.data.length; i += 4) {
      const srcA = layer.data[i + 3]! / 255
      if (srcA <= 0) continue
      const dstA = out.data[i + 3]! / 255
      const outA = srcA + dstA * (1 - srcA)
      if (outA <= 0) continue
      out.data[i] = Math.round((layer.data[i]! * srcA + out.data[i]! * dstA * (1 - srcA)) / outA)
      out.data[i + 1] = Math.round(
        (layer.data[i + 1]! * srcA + out.data[i + 1]! * dstA * (1 - srcA)) / outA,
      )
      out.data[i + 2] = Math.round(
        (layer.data[i + 2]! * srcA + out.data[i + 2]! * dstA * (1 - srcA)) / outA,
      )
      out.data[i + 3] = Math.round(outA * 255)
    }
  }
  return out
}

export function composeModelLayers(
  model: CharacterModel,
  buffers: Partial<Record<CharacterLayerSlot, RgbaBuffer>>,
): RgbaBuffer {
  const ordered = layerCompositionOrder(model)
    .map((slot) => buffers[slot])
    .filter((buffer): buffer is RgbaBuffer => Boolean(buffer))
  return composeLayers(ordered)
}
