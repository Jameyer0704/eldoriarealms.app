import fs from "node:fs"
import path from "node:path"

import { loadAuthoredLocations, type LocationRecord } from "@/lib/content/authored"
import { toCanonical, toLegacy } from "@/lib/game/location-id"
import { exploreSceneSchema, validateExploreScene, type ExploreScene } from "@/lib/game/explore/schema"
import { logger } from "@/lib/logger"

const DEFAULT_EXPLORE_DIR = path.join(process.cwd(), "content/eldoria/explore")

const SCENE_BATCH_PATTERN = /^batch-\d{2}-.+\.json$/i

let cachedByLocation: Map<string, ExploreScene> | null = null

export type LoadedExploreContent = {
  scenes: ExploreScene[]
  byLocationId: Map<string, ExploreScene>
}

export type ExploreValidationResult = {
  locationId: string
  source: string
  issues: string[]
}

export function clearExploreSceneCache(): void {
  cachedByLocation = null
}

export type ParseExploreSceneOptions = {
  /** When false, Zod parse only (Sage embed load); structural issues are reported separately. */
  strict?: boolean
}

type ReportInvalidScene = (source: string, error: unknown) => void
type SceneFileOptions = ParseExploreSceneOptions & {
  skipLocationIds?: Set<string>
  onInvalidScene?: ReportInvalidScene
}

export function parseExploreSceneValue(
  source: string,
  raw: unknown,
  options?: ParseExploreSceneOptions,
): ExploreScene {
  const parsed = exploreSceneSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`explore_scene_invalid:${source}:${parsed.error.message}`)
  }
  const strict = options?.strict !== false
  if (strict) {
    const structural = validateExploreScene(parsed.data)
    if (structural.length) {
      throw new Error(
        `explore_scene_validation:${source}:${parsed.data.locationId}:${structural.join(",")}`,
      )
    }
  }
  return parsed.data
}

/** Keep the error boundary around one record, including ID checks. */
function indexScene(
  byLocationId: Map<string, ExploreScene>,
  source: string,
  raw: unknown,
  options: SceneFileOptions,
  expectedId?: string,
) {
  try {
    if (options.skipLocationIds?.size) {
      const candidate = exploreSceneSchema.safeParse(raw)
      if (candidate.success && options.skipLocationIds.has(candidate.data.locationId)) return
    }
    const scene = parseExploreSceneValue(source, raw, options)
    if (expectedId !== undefined && scene.locationId !== expectedId) {
      throw new Error(`explore_location_id_mismatch:${expectedId}:${scene.locationId}`)
    }
    if (byLocationId.has(scene.locationId)) {
      throw new Error(`explore_duplicate_location:${scene.locationId}`)
    }
    byLocationId.set(scene.locationId, scene)
  } catch (error) {
    if (!options.onInvalidScene) throw error
    options.onInvalidScene(source, error)
  }
}

export function loadExploreScenesFromDir(
  exploreDir = DEFAULT_EXPLORE_DIR,
  options: SceneFileOptions = {},
): LoadedExploreContent {
  if (!fs.existsSync(exploreDir)) {
    return { scenes: [], byLocationId: new Map() }
  }

  const files = fs
    .readdirSync(exploreDir)
    .filter((f) => SCENE_BATCH_PATTERN.test(f))
    .sort()

  const byLocationId = new Map<string, ExploreScene>()
  for (const file of files) {
    let rows: unknown
    try {
      rows = JSON.parse(fs.readFileSync(path.join(exploreDir, file), "utf8"))
      if (!Array.isArray(rows)) throw new Error(`explore_content_not_array:${file}`)
    } catch (error) {
      if (!options.onInvalidScene) throw error
      options.onInvalidScene(file, error)
      continue
    }
    for (const [index, raw] of rows.entries()) {
      indexScene(byLocationId, `${file}:${index}`, raw, options)
    }
  }

  return { scenes: [...byLocationId.values()], byLocationId }
}

export function loadEmbeddedExploreScenes(
  locations: LocationRecord[],
  onInvalidScene?: ReportInvalidScene,
): LoadedExploreContent {
  const byLocationId = new Map<string, ExploreScene>()

  for (const location of locations) {
    if (location.kind === "region") continue
    if (!location.explore) continue
    indexScene(
      byLocationId,
      `location:${location.id}`,
      location.explore,
      { strict: false, onInvalidScene },
      location.id,
    )
  }

  return { scenes: [...byLocationId.values()], byLocationId }
}

/** Non-throwing validator for Sage-embedded explore blocks on authored locations. */
export function collectEmbeddedExploreValidationIssues(
  locations: LocationRecord[],
): ExploreValidationResult[] {
  const results: ExploreValidationResult[] = []

  for (const location of locations) {
    if (location.kind === "region") continue
    const explore = (location as LocationRecord & { explore?: unknown }).explore
    if (!explore) continue
    const source = `location:${location.id}`
    const issues: string[] = []
    const parsed = exploreSceneSchema.safeParse(explore)
    if (!parsed.success) {
      issues.push(parsed.error.message)
    } else {
      if (parsed.data.locationId !== location.id) {
        issues.push(`locationId mismatch: record ${location.id} vs explore ${parsed.data.locationId}`)
      }
      issues.push(...validateExploreScene(parsed.data))
    }
    if (issues.length) {
      results.push({ locationId: location.id, source, issues })
    }
  }

  return results
}

export function loadAllExploreScenes(input?: {
  exploreDir?: string
  locations?: LocationRecord[]
  onInvalidScene?: ReportInvalidScene
}): LoadedExploreContent {
  const exploreDir = input?.exploreDir ?? DEFAULT_EXPLORE_DIR
  const locations = input?.locations ?? []
  const embedded = loadEmbeddedExploreScenes(locations, input?.onInvalidScene)
  // Even an invalid embed supersedes its obsolete sidecar. Only the affected
  // room should fall back to the map, never to a second version of the scene.
  const authoredIds = locations.filter((l) => l.kind !== "region" && l.explore).map((l) => l.id)
  const sidecar = loadExploreScenesFromDir(exploreDir, {
    skipLocationIds: new Set(authoredIds),
    strict: true,
    onInvalidScene: input?.onInvalidScene,
  })

  const byLocationId = new Map(sidecar.byLocationId)
  for (const [id, scene] of embedded.byLocationId) {
    byLocationId.set(id, scene)
  }

  return { scenes: [...byLocationId.values()], byLocationId }
}

export function getExploreSceneByLocationId(
  locationId: string,
  options?: { exploreDir?: string; locations?: LocationRecord[] },
): ExploreScene | undefined {
  const canonical = toCanonical(locationId) ?? locationId
  if (options?.locations || options?.exploreDir) {
    const locations = options.locations ?? loadAuthoredLocations()
    const match = locations.find(
      (l) => l.kind !== "region" && (l.id === canonical || l.id === locationId || toLegacy(l.id) === locationId),
    )
    if (match?.explore) {
      return parseExploreSceneValue(`location:${match.id}`, match.explore, { strict: false })
    }
    const { byLocationId } = loadAllExploreScenes({
      exploreDir: options.exploreDir,
      locations,
    })
    return byLocationId.get(canonical) ?? byLocationId.get(locationId)
  }
  if (!cachedByLocation) {
    // Only the runtime index tolerates partial content. Standalone validators
    // still throw on invalid records so an author can fix them before release.
    let incomplete = false
    const report: ReportInvalidScene = (source, error) => {
      incomplete = true
      if (error instanceof SyntaxError) {
        // JSON.parse can include a fragment of the file in its error message.
        logger.error("explore_scene_batch_invalid_json", { source })
        return
      }
      logger.error("explore_scene_skipped", { source, reason: String(error).split("\n", 1)[0] })
    }
    const locations = loadAuthoredLocations({ onInvalidLocation: report })
    cachedByLocation = loadAllExploreScenes({
      locations,
      onInvalidScene: report,
    }).byLocationId
    if (incomplete) {
      logger.warn("explore_scene_cache_incomplete", { loaded: cachedByLocation.size })
    }
  }
  return cachedByLocation.get(canonical) ?? cachedByLocation.get(locationId)
}

export function requireExploreSceneByLocationId(
  locationId: string,
  options?: { exploreDir?: string; locations?: LocationRecord[] },
): ExploreScene {
  const scene = getExploreSceneByLocationId(locationId, options)
  if (!scene) throw new Error(`explore_unknown_location:${locationId}`)
  return scene
}
