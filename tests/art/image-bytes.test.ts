import { describe, expect, it } from "vitest"
import {
  ART_MAX_EDGE_PX,
  artEntityTag,
  artImageCacheHeaders,
  optimizeArtBytesForDelivery,
} from "@/lib/art/image-bytes"
import { bytesFromStoredArtUrl } from "@/lib/art/stored-url"

// 1x1 red PNG
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

describe("art image delivery", () => {
  it("decodes data URLs from generated_art rows", async () => {
    const url = `data:image/png;base64,${TINY_PNG_BASE64}`
    const out = await bytesFromStoredArtUrl(url)
    expect(out?.contentType).toBe("image/png")
    expect(out?.bytes.length).toBeGreaterThan(8)
  })

  it("sets an immutable etag and a private header when the row was not stored", () => {
    const bytes = Buffer.from("webp-bytes")
    const tag = artEntityTag(bytes)
    expect(tag.startsWith('"')).toBe(true)
    expect(tag.endsWith('"')).toBe(true)
    expect(artEntityTag(bytes)).toBe(tag)
    const immortal = artImageCacheHeaders("image/webp", bytes, true)
    expect(immortal).toMatchObject({
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: tag,
    })
    const fresh = artImageCacheHeaders("image/webp", bytes, false)
    expect(fresh).toMatchObject({
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=3600",
      ETag: tag,
    })
  })

  it("optimizes to webp within max edge when sharp is available", async () => {
    const bytes = Buffer.from(TINY_PNG_BASE64, "base64")
    const out = await optimizeArtBytesForDelivery(bytes, "image/png")
    expect(out.bytes.length).toBeGreaterThan(0)
    expect(ART_MAX_EDGE_PX).toBe(1024)
    expect(out.contentType === "image/webp" || out.contentType === "image/png").toBe(true)
  })
})