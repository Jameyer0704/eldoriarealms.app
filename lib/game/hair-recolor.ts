/** Dark plum outline for cartoon creator layers (Lyra spec). */
export const CREATOR_OUTLINE_HEX = "#2A1B33"

const OUTLINE_LUM = 0.14

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "")
  const full = normalized.length === 3 ? normalized.split("").map((c) => c + c).join("") : normalized
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminance(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load hair layer: ${src}`))
    img.src = src
  })
}

/**
 * Lyra hair recolor: scale target hair color by each pixel's brightness relative to
 * the layer median; darkest pixels stay as the fixed outline.
 */
export async function recolorHairLayerDataUrl(src: string, hairHex: string): Promise<string> {
  const img = await loadImage(src)
  const canvas = document.createElement("canvas")
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas not supported")
  ctx.drawImage(img, 0, 0)
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)

  const samples: number[] = []
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 12) continue
    samples.push(luminance(data[i]!, data[i + 1]!, data[i + 2]!))
  }
  samples.sort((a, b) => a - b)
  const median = samples[Math.floor(samples.length / 2)] ?? 0.45

  const [tr, tg, tb] = hexToRgb(hairHex)
  const [or, og, ob] = hexToRgb(CREATOR_OUTLINE_HEX)

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]!
    if (alpha < 12) continue
    const lum = luminance(data[i]!, data[i + 1]!, data[i + 2]!)
    if (lum <= OUTLINE_LUM || lum < median * 0.32) {
      data[i] = or
      data[i + 1] = og
      data[i + 2] = ob
      continue
    }
    const scale = median > 0 ? lum / median : 1
    data[i] = clampByte(tr * scale)
    data[i + 1] = clampByte(tg * scale)
    data[i + 2] = clampByte(tb * scale)
  }

  ctx.putImageData(new ImageData(data, width, height), 0, 0)
  return canvas.toDataURL("image/webp", 0.9)
}

const cache = new Map<string, Promise<string>>()

export function cachedHairRecolor(src: string, hairHex: string): Promise<string> {
  const key = `${src}|${hairHex}`
  let pending = cache.get(key)
  if (!pending) {
    pending = recolorHairLayerDataUrl(src, hairHex)
    cache.set(key, pending)
  }
  return pending
}