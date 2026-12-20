import fs from "node:fs"
import path from "node:path"

import { loadAuthoredLocations, type LocationRecord } from "@/lib/content/authored"
import { exploreSceneSchema, validateExploreScene, type ExploreScene } from "@/lib/game/explore/schema"

const DEFAULT_EXPLORE_DIR = path.join(process.cwd(), "content/eldoria/explore")

const SCENE_BATCH_PATTERN = /^batch-\d{2}-.+\.json$/i

// Runtime lookups parse only the requested embedded scene. Keep the full
// catalogue loader below for validation and tooling.
let runtimeIndex: ReturnType<typeof indexScenes> | undefined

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
  runtimeIndex = undefined
}

export type ParseExploreSceneOptions = {
  /** When false, Zod parse only (Sage embed load); structural issues are reported separately. */
  strict?: boolean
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

function parseSceneFile(
  filePath: string,
  raw: unknown,
  options?: ParseExploreSceneOptions & { skipLocationIds?: Set<string> },
): ExploreScene[] {
  if (!Array.isArray(raw)) {
    throw new Error(`explore_content_not_array:${path.basename(filePath)}`)
  }
  const scenes: ExploreScene[] = []
  for (let i = 0; i < raw.length; i++) {
    if (options?.skipLocationIds?.size) {
      const candidate = exploreSceneSchema.safeParse(raw[i])
      if (candidate.success && options.skipLocationIds.has(candidate.data.locationId)) continue
    }
    scenes.push(parseExploreSceneValue(`${path.basename(filePath)}:${i}`, raw[i], options))
  }
  return scenes
}

export function loadExploreScenesFromDir(
  exploreDir = DEFAULT_EXPLORE_DIR,
  options?: ParseExploreSceneOptions & { skipLocationIds?: Set<string> },
): LoadedExploreContent {
  if (!fs.existsSync(exploreDir)) {
    return { scenes: [], byLocationId: new Map() }
  }

  const files = fs
    .readdirSync(exploreDir)
    .filter((f) => SCENE_BATCH_PATTERN.test(f))
    .sort()

  const scenes: ExploreScene[] = []
  for (const file of files) {
    const filePath = path.join(exploreDir, file)
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
    scenes.push(...parseSceneFile(filePath, raw, options))
  }

  const byLocationId = new Map<string, ExploreScene>()
  for (const scene of scenes) {
    if (byLocationId.has(scene.locationId)) {
      throw new Error(`explore_duplicate_location:${scene.locationId}`)
    }
    byLocationId.set(scene.locationId, scene)
  }

  return { scenes, byLocationId }
}

function parseEmbeddedScene(location: LocationRecord): ExploreScene {
  const scene = parseExploreSceneValue(`location:${location.id}`, location.explore, { strict: false })
  if (scene.locationId !== location.id) {
    throw new Error(`explore_location_id_mismatch:${location.id}:${scene.locationId}`)
  }
  return scene
}

export function loadEmbeddedExploreScenes(locations: LocationRecord[]): LoadedExploreContent {
  const scenes: ExploreScene[] = []
  const byLocationId = new Map<string, ExploreScene>()

  for (const location of locations) {
    if (location.kind === "region" || !location.explore) continue
    const scene = parseEmbeddedScene(location)
    if (byLocationId.has(scene.locationId)) {
      throw new Error(`explore_duplicate_location:${scene.locationId}`)
    }
    scenes.push(scene)
    byLocationId.set(scene.locationId, scene)
  }

  return { scenes, byLocationId }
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
}): LoadedExploreContent {
  const exploreDir = input?.exploreDir ?? DEFAULT_EXPLORE_DIR
  const embedded = input?.locations
    ? loadEmbeddedExploreScenes(input.locations)
    : { scenes: [], byLocationId: new Map<string, ExploreScene>() }
  const sidecar = loadExploreScenesFromDir(exploreDir, {
    skipLocationIds: new Set(embedded.byLocationId.keys()),
    strict: true,
  })

  const byLocationId = new Map(sidecar.byLocationId)
  for (const [id, scene] of embedded.byLocationId) {
    byLocationId.set(id, scene)
  }

  return { scenes: [...sidecar.scenes, ...embedded.scenes.filter((s) => !sidecar.byLocationId.has(s.locationId))], byLocationId }
}

function indexScenes(locations: LocationRecord[], exploreDir?: string) {
  const embedded = new Map<string, LocationRecord>()
  const aliases = new Map<string, string>()
  for (const location of locations) {
    if (location.kind === "region") continue
    // Map travel uses the graph's repo_id, while hotspots use the authored id.
    // This applies whether the scene is embedded or in a separate batch.
    if (typeof location.repo_id === "string") aliases.set(location.repo_id, location.id)
    if (!location.explore) continue
    if (embedded.has(location.id)) throw new Error(`explore_duplicate_location:${location.id}`)
    embedded.set(location.id, location)
  }
  const { byLocationId } = loadExploreScenesFromDir(exploreDir, {
    skipLocationIds: new Set(embedded.keys()),
  })
  return { embedded, aliases, byLocationId }
}

export function getExploreSceneByLocationId(
  locationId: string,
  options?: { exploreDir?: string; locations?: LocationRecord[] },
): ExploreScene | undefined {
  const index = options
    ? indexScenes(options.locations ?? loadAuthoredLocations(), options.exploreDir)
    : (runtimeIndex ??= indexScenes(loadAuthoredLocations()))
  const id = index.aliases.get(locationId) ?? locationId
  const record = index.embedded.get(id)
  if (record && !index.byLocationId.has(id)) {
    index.byLocationId.set(id, parseEmbeddedScene(record))
  }
  return index.byLocationId.get(id)
}

export function requireExploreSceneByLocationId(
  locationId: string,
  options?: { exploreDir?: string; locations?: LocationRecord[] },
): ExploreScene {
  const scene = getExploreSceneByLocationId(locationId, options)
  if (!scene) throw new Error(`explore_unknown_location:${locationId}`)
  return scene
}