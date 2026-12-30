import fs from "node:fs"
import path from "node:path"
import { spawnNpcs } from "@/lib/world2d/npc/index"

export const ROOT = process.cwd()

export function readJson(rel: string): any {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"))
}

export function batchFiles(kind: string): string[] {
  return fs
    .readdirSync(path.join(ROOT, "content/eldoria", kind))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => path.join("content/eldoria", kind, f))
}

export function loadRawDialogue(): Array<Record<string, any> & { __file: string }> {
  const out: Array<Record<string, any> & { __file: string }> = []
  for (const f of batchFiles("dialogue")) for (const r of readJson(f)) out.push({ ...r, __file: f })
  return out
}

export function loadRawKind(kind: string): Array<Record<string, any>> {
  const out: Array<Record<string, any>> = []
  for (const f of batchFiles(kind)) out.push(...readJson(f))
  return out
}

export function mockSprite(x: number, y: number, textureKey = "npc-marker") {
  return {
    x,
    y,
    texture: { key: textureKey },
    played: [] as string[],
    anims: {
      play(key: string) {
        return this
      },
    },
    scene: { anims: { exists: () => true } },
    setScale() { return this },
    setOrigin() { return this },
    setDepth() { return this },
    setTexture(key: string) {
      this.texture = { key }
      return this
    },
    setPosition(nx: number, ny: number) {
      this.x = nx
      this.y = ny
      return this
    },
  }
}

export function mockScene(textures: string[] = ["npc-marker"]) {
  const set = new Set(textures)
  const created: Array<ReturnType<typeof mockSprite>> = []
  return {
    created,
    add: {
      sprite: (x: number, y: number, key: string) => {
        const s = mockSprite(x, y, key)
        created.push(s)
        return s
      },
    },
    textures: { exists: (k: string) => set.has(k) },
    anims: { exists: () => true, create: () => undefined },
  }
}

export function loadMap(rel: string) {
  return readJson(rel)
}

export function spawnMap(rel: string, scene = mockScene()) {
  const map = loadMap(rel)
  const handle = spawnNpcs(scene as never, map, undefined)
  return { scene, map, handle }
}
