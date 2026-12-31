import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { LEVELS, LEVEL_IDS } from "@/lib/world3d/levels/catalog"
import { estimateLevelDrawCalls, getNavmeshGeometry, levelPackUrls } from "@/lib/world3d/levels/builder"
import { TERRAIN_TEXTURE_URLS } from "@/lib/world3d/levels/environment"
import { PROP_REGISTRY } from "@/lib/world3d/levels/props-registry"
import { parseLevelDef } from "@/lib/world3d/levels/schema"

const ROOT = process.cwd()

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"))
}

function walkJson(dir: string, acc: unknown[] = []): unknown[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) walkJson(path, acc)
    else if (name.endsWith(".json")) acc.push(readJson(path))
  }
  return acc
}

function collectContent() {
  const locations = new Map<string, { npcIds: Set<string>; connections: Set<string>; hotspots: Map<string, { type: string; refId?: string }>; exits: Map<string, string> }>()
  const itemIds = new Set<string>()
  const shopIds = new Set<string>()
  const npcIds = new Set<string>()

  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const child of node) visit(child)
      return
    }
    if (!node || typeof node !== "object") return
    const record = node as Record<string, unknown>
    if (typeof record.id === "string" && record.id.startsWith("i-")) itemIds.add(record.id)
    if (typeof record.id === "string" && record.id.startsWith("shop-")) shopIds.add(record.id)
    if (typeof record.id === "string" && record.id.startsWith("loc-") && record.explore && typeof record.explore === "object") {
      const explore = record.explore as Record<string, unknown>
      const hotspots = new Map<string, { type: string; refId?: string }>()
      const exits = new Map<string, string>()
      const locNpcs = new Set<string>()
      for (const npc of (record.npc_ids as string[] | undefined) ?? []) {
        locNpcs.add(npc)
        npcIds.add(npc)
      }
      for (const hotspot of (explore.hotspots as Array<Record<string, unknown>> | undefined) ?? []) {
        if (typeof hotspot.id !== "string") continue
        hotspots.set(hotspot.id, {
          type: String(hotspot.type ?? ""),
          refId: typeof hotspot.refId === "string" ? hotspot.refId : undefined,
        })
      }
      for (const exit of (explore.exits as Array<Record<string, unknown>> | undefined) ?? []) {
        if (typeof exit.hotspotId === "string" && typeof exit.to === "string") exits.set(exit.hotspotId, exit.to)
      }
      const connections = new Set<string>()
      for (const connection of (record.connections as Array<Record<string, unknown>> | undefined) ?? []) {
        if (typeof connection.to === "string") connections.add(connection.to)
      }
      locations.set(record.id, { npcIds: locNpcs, connections, hotspots, exits })
    }
    for (const value of Object.values(record)) visit(value)
  }

  for (const file of walkJson(join(ROOT, "content"))) visit(file)
  return { locations, itemIds, shopIds, npcIds }
}

describe("world3d level defs", () => {
  const content = collectContent()

  it("parses every authored LevelDef against the shared schema", () => {
    expect(LEVEL_IDS.length).toBeGreaterThanOrEqual(7)
    expect(LEVEL_IDS).toEqual(
      expect.arrayContaining([
        "loc-harbor-docks",
        "loc-salt-market",
        "loc-lantern-lark",
        "loc-salt-archive",
        "loc-maren-manor",
        "loc-tide-observatory",
        "loc-lantern-bridge",
        "loc-tarnished-flagon",
        "loc-cider-cellar",
        "loc-hesk-orchard",
        "loc-moonpetal-grove",
        "loc-moon-garden",
      ]),
    )
    for (const level of LEVELS) {
      expect(parseLevelDef(level).locationId).toBe(level.locationId)
    }
  })

  it("binds locations, NPCs, items, examine ids, and exits to content", () => {
    for (const level of LEVELS) {
      const authored = content.locations.get(level.locationId)
      expect(authored, level.locationId).toBeTruthy()
      if (!authored) continue

      for (const hotspot of level.hotspots) {
        const source = authored.hotspots.get(hotspot.id)
        expect(source, `${level.locationId} missing content hotspot ${hotspot.id}`).toBeTruthy()
        if (hotspot.kind === "npc") {
          expect(hotspot.refId).toBe(source?.refId)
          expect(authored.npcIds.has(hotspot.refId) || content.npcIds.has(hotspot.refId)).toBe(true)
        } else if (hotspot.kind === "item") {
          expect(content.itemIds.has(hotspot.refId)).toBe(true)
        } else if (hotspot.kind === "door") {
          expect(hotspot.refId.includes("->")).toBe(true)
          expect(authored.exits.has(hotspot.id)).toBe(true)
        } else {
          const expected = source?.refId || hotspot.id
          expect(hotspot.refId).toBe(expected)
          if (hotspot.refId.startsWith("shop-")) expect(content.shopIds.has(hotspot.refId)).toBe(true)
        }
      }

      for (const exit of level.exits) {
        expect(authored.exits.get(exit.id)).toBe(exit.toLocationId)
        expect(authored.connections.has(exit.toLocationId)).toBe(true)
      }

      for (const [hotspotId, source] of authored.hotspots) {
        if (source.type === "npc" || source.type === "loot" || source.type === "shop" || source.type === "object" || source.type === "container" || source.type === "door") {
          expect(level.hotspots.some((hotspot) => hotspot.id === hotspotId), `${level.locationId} unbound ${hotspotId}`).toBe(true)
        }
      }
      for (const exitId of authored.exits.keys()) {
        expect(level.exits.some((exit) => exit.id === exitId), `${level.locationId} unbound exit ${exitId}`).toBe(true)
      }
    }
  })

  it("only places registered props whose packed files exist", () => {
    for (const level of LEVELS) {
      for (const placement of level.props) {
        expect(PROP_REGISTRY[placement.modelId], placement.modelId).toBeTruthy()
      }
      for (const url of levelPackUrls(level)) {
        const file = join(ROOT, "public", url)
        expect(statSync(file).isFile()).toBe(true)
      }
    }
  })

  it("keeps each level within the 3 MB and 150 draw-call budgets", () => {
    for (const level of LEVELS) {
      const packBytes = levelPackUrls(level).reduce((sum, url) => sum + statSync(join(ROOT, "public", url)).size, 0)
      const textureBytes = TERRAIN_TEXTURE_URLS.reduce((sum, url) => sum + statSync(join(ROOT, "public", url)).size, 0)
      expect(packBytes + textureBytes, level.locationId).toBeLessThanOrEqual(3 * 1024 * 1024)
      expect(estimateLevelDrawCalls(level), level.locationId).toBeLessThan(150)
    }
  })

  it("exports walkable and obstacle navmesh source geometry", () => {
    for (const level of LEVELS) {
      const [walkable, obstacles] = getNavmeshGeometry(level)
      expect(walkable.getAttribute("position").count).toBeGreaterThan(0)
      expect(obstacles.getAttribute("position").count).toBeGreaterThan(0)
      expect(walkable.getIndex()?.count ?? 0).toBeGreaterThan(0)
    }
  })
})

describe("dev levels route", () => {
  it("gates the viewer to non-production and noindexes it", () => {
    const page = readFileSync(join(ROOT, "app/dev/levels/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
    const viewer = readFileSync(join(ROOT, "app/dev/levels/levels-viewer.tsx"), "utf8")
    expect(viewer).toMatch(/useState\(false\)/)
    expect(viewer).toMatch(/Show markers/)
  })
})

describe("rivervale and moon authored levels", () => {
  const authored = [
    "loc-tarnished-flagon",
    "loc-cider-cellar",
    "loc-hesk-orchard",
    "loc-moonpetal-grove",
    "loc-moon-garden",
  ] as const

  it("registers spawn, exits, hotspots, and a walkable navmesh for each new level", () => {
    for (const id of authored) {
      const level = LEVELS.find((entry) => entry.locationId === id)
      expect(level, id).toBeTruthy()
      if (!level) continue
      expect(level.spawn).toHaveLength(3)
      expect(level.exits.length).toBeGreaterThan(0)
      expect(level.hotspots.some((hotspot) => hotspot.kind === "npc")).toBe(true)
      const [walkable, obstacles] = getNavmeshGeometry(level)
      expect(walkable.getAttribute("position").count).toBeGreaterThan(0)
      expect(obstacles.getAttribute("position").count).toBeGreaterThan(0)
    }
  })
})

describe("period set dressing", () => {
  const banned = ["rest-dinner", "rest-oven", "rest-cabinet", "furn-lamp", "furn-lamp-table", "rest-jar", "rest-counter"]

  it("does not place modern kitchen or fabric-shade lamps", () => {
    for (const level of LEVELS) {
      for (const placement of level.props) {
        expect(banned, `${level.locationId} ${placement.modelId}`).not.toContain(placement.modelId)
      }
    }
  })
})
