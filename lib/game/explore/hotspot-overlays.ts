import fs from "node:fs"
import path from "node:path"
import { z } from "zod"

import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import { hotspotShapeSchema, pointSchema } from "@/lib/game/explore/schema"
import {
  exploreStartClearsNpcs,
  resolveExploreStart,
} from "@/lib/game/explore/start-clearance"
import {
  EXPLORE_LYRA_NPC_DISPLAY_HEIGHT_PX,
  EXPLORE_LYRA_PLAYER_DISPLAY_HEIGHT_PX,
  exploreRendererSpriteSizes,
} from "@/lib/game/explore/sprite-display"

const overlayDir = path.join(process.cwd(), "content/eldoria/explore/hotspot-overlays")

const overlayPatchSchema = z.object({
  locationId: z.string(),
  note: z.string().optional(),
  focal: pointSchema.optional(),
  spawns: z.object({ default: pointSchema.optional() }).catchall(pointSchema).optional(),
  hotspots: z.record(
    z.object({
      shape: hotspotShapeSchema.optional(),
      standAt: pointSchema.optional(),
      mobile: pointSchema.optional(),
    }),
  ),
  npcSpawns: z
    .record(
      z.object({
        at: pointSchema.optional(),
        facing: z.enum(["left", "right"]).optional(),
      }),
    )
    .optional(),
})

export type HotspotOverlayFile = z.infer<typeof overlayPatchSchema>

export function loadHotspotOverlay(locationId: string): HotspotOverlayFile | null {
  const file = path.join(overlayDir, `${locationId}.json`)
  if (!fs.existsSync(file)) return null
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown
  const parsed = overlayPatchSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`hotspot_overlay_invalid:${locationId}:${parsed.error.message}`)
  }
  return parsed.data
}

/** Renderer-only: Lyra-traced zones until Wren signs off Sage JSON (batch-10 §1.5). */
export function applyHotspotOverlay(scene: ExploreScene, overlay: HotspotOverlayFile | null): ExploreScene {
  if (!overlay || overlay.locationId !== scene.locationId) return scene

  const hotspots: ExploreHotspot[] = scene.hotspots.map((h) => {
    const patch = overlay.hotspots[h.id]
    if (!patch) return h
    return {
      ...h,
      ...(patch.shape ? { shape: patch.shape } : {}),
      ...(patch.standAt ? { standAt: patch.standAt } : {}),
      ...(patch.mobile ? { mobile: patch.mobile } : {}),
    }
  })

  const spawns = { ...scene.spawns }
  if (overlay.spawns) {
    for (const [key, pt] of Object.entries(overlay.spawns)) {
      spawns[key] = pt
    }
  }

  const npcSpawns = scene.npcSpawns.map((spawn) => {
    const patch = overlay.npcSpawns?.[spawn.npcId]
    if (!patch) return spawn
    return {
      ...spawn,
      ...(patch.at ? { at: patch.at } : {}),
      ...(patch.facing ? { facing: patch.facing } : {}),
    }
  })

  return {
    ...scene,
    focal: overlay.focal ?? scene.focal,
    spawns,
    hotspots,
    npcSpawns,
  }
}

export function sceneForRenderer(scene: ExploreScene): ExploreScene {
  const merged = applyHotspotOverlay(scene, loadHotspotOverlay(scene.locationId))
  // Keep the Harbor start clear of every NPC sprite footprint.
  if (merged.locationId !== "loc-harbor-docks") return merged
  const rendered = exploreRendererSpriteSizes()
  const renderedStart = resolveExploreStart(merged, merged.spawns.default, rendered)
  const lyra = {
    playerHeightPx: Math.max(rendered.playerHeightPx, EXPLORE_LYRA_PLAYER_DISPLAY_HEIGHT_PX),
    npcHeightPx: Math.max(rendered.npcHeightPx, EXPLORE_LYRA_NPC_DISPLAY_HEIGHT_PX),
  }
  const start = exploreStartClearsNpcs(merged, renderedStart, lyra)
    ? renderedStart
    : resolveExploreStart(merged, renderedStart, lyra)
  return {
    ...merged,
    spawns: {
      ...merged.spawns,
      default: start,
    },
  }
}
