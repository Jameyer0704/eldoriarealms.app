import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import {
  eldoriaHeroPlatePath,
  eldoriaLocationPlatePath,
  eldoriaPortraitPath,
} from "@/lib/art/eldoria-plates"
import { REGION_HERO_IMAGE } from "@/lib/world/region-public"
import type { PlaceRegionId } from "@/lib/content/places"

/** Existing public placeholder used when a library key has no dedicated static plate. */
export const LIBRARY_ART_PLACEHOLDER_PATH = "/images/hero-banner.webp"

const STATE_STATIC_PATHS: Record<string, string> = {
  "state.empty_inventory": "/images/eldoria/cartoon/ui/empty-satchel.webp",
  "state.empty_quests": "/images/eldoria/cartoon/ui/empty-quests.webp",
  "state.empty_state": "/images/eldoria/cartoon/ui/empty-places.webp",
}

function publicDiskPath(webPath: string): string | null {
  if (!webPath.startsWith("/images/") || webPath.includes("..") || webPath.includes("\\")) {
    return null
  }
  return join(process.cwd(), "public", webPath.slice(1))
}

function existingPublicPath(webPath: string): string | null {
  const disk = publicDiskPath(webPath)
  if (!disk || !existsSync(disk)) return null
  return webPath
}

function contentTypeForPath(webPath: string): string {
  if (webPath.endsWith(".webp")) return "image/webp"
  if (webPath.endsWith(".png")) return "image/png"
  if (webPath.endsWith(".jpg") || webPath.endsWith(".jpeg")) return "image/jpeg"
  if (webPath.endsWith(".svg")) return "image/svg+xml"
  return "application/octet-stream"
}

function candidateStaticPaths(assetKey: string): string[] {
  const paths: string[] = []

  if (assetKey === "landing.hero" || assetKey.startsWith("page.hero.")) {
    paths.push(eldoriaHeroPlatePath("desktop"), eldoriaHeroPlatePath("mobile"))
  }

  const character = /^char\.([a-z0-9_]+)\.(portrait|mood|scene)$/.exec(assetKey)
  if (character) {
    paths.push(eldoriaPortraitPath(character[1], "neutral"))
  }

  const location = /^location\.([a-z0-9_]+)(?:\.(dusk))?$/.exec(assetKey)
  if (location) {
    paths.push(eldoriaLocationPlatePath(location[1], location[2] ? "dusk" : "day"))
  }

  const region = /^region\.([a-z0-9_]+)$/.exec(assetKey)
  if (region && region[1] in REGION_HERO_IMAGE) {
    paths.push(REGION_HERO_IMAGE[region[1] as PlaceRegionId])
  }

  const statePath = STATE_STATIC_PATHS[assetKey]
  if (statePath) paths.push(statePath)

  paths.push(LIBRARY_ART_PLACEHOLDER_PATH, "/images/hero-mobile-9x16.jpg")
  return paths
}

/** Public URL of the existing static or placeholder art for a library key. */
export function staticArtPathForKey(assetKey: string): string {
  for (const candidate of candidateStaticPaths(assetKey)) {
    const existing = existingPublicPath(candidate)
    if (existing) return existing
  }
  return LIBRARY_ART_PLACEHOLDER_PATH
}

/** Read committed static/placeholder bytes for a library key. Never generates. */
export async function readStaticArtForKey(
  assetKey: string,
): Promise<{ bytes: Buffer; contentType: string; path: string } | null> {
  const path = staticArtPathForKey(assetKey)
  const disk = publicDiskPath(path)
  if (!disk) return null
  try {
    const bytes = await readFile(disk)
    if (bytes.byteLength === 0) return null
    return { bytes, contentType: contentTypeForPath(path), path }
  } catch {
    return null
  }
}
