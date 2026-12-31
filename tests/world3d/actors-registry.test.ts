import { existsSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { ANIM_STATES, HUMANOID_CLIP_MAP, SKELETON_CLIP_MAP } from "@/lib/world3d/actors/clips"
import { coversEveryAnimState } from "@/lib/world3d/actors/animation-machine"
import {
  MODEL_REGISTRY,
  getModelDef,
  listModelIds,
  resolveModelId,
  uniqueCharacterFiles,
} from "@/lib/world3d/actors/registry"

const ROOT = process.cwd()

describe("world3d actor registry", () => {
  it("covers player classes, authored NPCs, townsfolk, thugs, and skeletons", () => {
    const ids = listModelIds()
    for (const id of [
      "player.fighter",
      "player.wizard",
      "player.rogue",
      "player.ranger",
      "player.barbarian",
      "player.knight",
      "npc.nerissa",
      "npc.cael",
      "npc.kael",
      "npc.townsfolk.merchant",
      "npc.townsfolk.fisher",
      "npc.townsfolk.guard",
      "enemy.dock-thug",
      "enemy.skeleton.minion",
      "enemy.skeleton.warrior",
    ]) {
      expect(ids).toContain(id)
    }
  })

  it("maps every AnimState on humanoid and skeleton clip maps", () => {
    expect(coversEveryAnimState(HUMANOID_CLIP_MAP)).toBe(true)
    expect(coversEveryAnimState(SKELETON_CLIP_MAP)).toBe(true)
    for (const state of ANIM_STATES) {
      expect(HUMANOID_CLIP_MAP[state]).toBeTruthy()
      expect(SKELETON_CLIP_MAP[state]).toBeTruthy()
    }
  })

  it("resolves authored aliases and falls back safely", () => {
    expect(resolveModelId("nerissa-solis")).toBe("npc.nerissa")
    expect(resolveModelId("cael-maren")).toBe("npc.cael_maren")
    expect(getModelDef("npc.kael").url).toContain("kael.glb")
    expect(getModelDef("unknown-model").id).toBe("player.fighter")
    expect(getModelDef("npc.nerissa").url).toContain("nerissa.glb")
    expect(getModelDef("npc.nerissa").outfit?.tint?.hair).toBe("#c43b2c")
    expect(getModelDef("npc.cael").url).toContain("cael.glb")
    expect(getModelDef("player.fighter").url).toContain("fighter.glb")
    expect(getModelDef("player.wizard").url).toContain("wizard.glb")
    expect(getModelDef("player.rogue").url).toContain("rogue.glb")
    expect(getModelDef("player.ranger").url).toContain("ranger.glb")
  })

  it("ships optimized glbs for every unique character file", () => {
    for (const url of uniqueCharacterFiles()) {
      const file = join(ROOT, "public", url)
      expect(existsSync(file), file).toBe(true)
      const bytes = statSync(file).size
      expect(bytes).toBeGreaterThan(1000)
      const magic = readFileSync(file).subarray(0, 4).toString("utf8")
      expect(magic).toBe("glTF")
    }
    for (const def of Object.values(MODEL_REGISTRY)) {
      for (const url of def.animUrls) {
        expect(existsSync(join(ROOT, "public", url)), url).toBe(true)
      }
    }
  })
})
