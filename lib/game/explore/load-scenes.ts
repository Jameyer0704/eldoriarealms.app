import fs from "node:fs"
import path from "node:path"

import { exploreSceneSchema, validateExploreScene, type ExploreScene } from "@/lib/game/explore/schema"

const DEFAULT_EXPLORE_DIR = path.join(process.cwd(), "content/eldoria/explore")

let cachedByLocation: Map<string, ExploreScene> | null = null

export type LoadedExploreContent = {
  scenes: ExploreScene[]
  byLocationId: Map<string, ExploreScene>
}

export function clearExploreSceneCache(): void {
  cachedByLocation = null
}

function parseSceneFile(filePath: string, raw: unknown): ExploreScene[] {
  if (!Array.isArray(raw)) {
    throw new Error(`explore_content_not_array:${path.basename(filePath)}`)
  }
  const scenes: ExploreScene[] = []
  for (let i = 0; i < raw.length; i++) {
    const parsed = exploreSceneSchema.safeParse(raw[i])
    if (!parsed.success) {
      throw new Error(`explore_scene_invalid:${path.basename(filePath)}:${i}:${parsed.error.message}`)
    }
    const structural = validateExploreScene(parsed.data)
    if (structural.length) {
      throw new Error(`explore_scene_validation:${path.basename(filePath)}:${parsed.data.locationId}:${structural.join(",")}`)
    }
    scenes.push(parsed.data)
  }
  return scenes
}

export function loadExploreScenesFromDir(exploreDir = DEFAULT_EXPLORE_DIR): LoadedExploreContent {
  if (!fs.existsSync(exploreDir)) {
    return { scenes: [], byLocationId: new Map() }
  }

  const files = fs
    .readdirSync(exploreDir)
    .filter((f) => f.endsWith(".json"))
    .sort()

  const scenes: ExploreScene[] = []
  for (const file of files) {
    const filePath = path.join(exploreDir, file)
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown
    scenes.push(...parseSceneFile(filePath, raw))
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

export function getExploreSceneByLocationId(
  locationId: string,
  exploreDir = DEFAULT_EXPLORE_DIR,
): ExploreScene | undefined {
  if (!cachedByLocation) {
    const loaded = loadExploreScenesFromDir(exploreDir)
    cachedByLocation = loaded.byLocationId
  }
  return cachedByLocation.get(locationId)
}

export function requireExploreSceneByLocationId(locationId: string, exploreDir = DEFAULT_EXPLORE_DIR): ExploreScene {
  const scene = getExploreSceneByLocationId(locationId, exploreDir)
  if (!scene) throw new Error(`explore_unknown_location:${locationId}`)
  return scene
}