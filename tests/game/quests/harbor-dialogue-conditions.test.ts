import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, describe, expect, it } from "vitest"
import conditions from "@/content/eldoria/dialogue-conditions/harbor11.json"
import { loadAuthoredDialogue } from "@/lib/content/authored"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import type { StoryMemory } from "@/lib/game/story-memory"
import { line, oldSave } from "./pack-fixture"

const roots: string[] = []
afterAll(() => {
 for (const root of roots) rmSync(root, { recursive: true, force: true })
})

function rootWith(dialogue: unknown[]) {
 const root = mkdtempSync(join(tmpdir(), "eldoria-harbor-done-"))
 roots.push(root)
 cpSync(join(process.cwd(), "content/eldoria"), root, { recursive: true })
 writeFileSync(join(root, "dialogue", "qa-harbor-conditions.json"), JSON.stringify(dialogue))
 return root
}

describe("Harbor dialogue completion defaults", () => {
 const mapping: Record<string, string> = conditions

 it("maps every Harbor batch-11 hook to a known Harbor quest", () => {
   expect(Object.keys(mapping)).toEqual(
     Array.from({ length: 25 }, (_, i) => "harbor11-hook-" + (50 + i)),
   )
   const quests = JSON.parse(
     readFileSync(join(process.cwd(), "content/eldoria/quests/batch-01-harbor.json"), "utf8"),
   ) as { id: string }[]
   const ids = new Set(quests.map((q) => q.id))
   for (const quest of Object.values(mapping)) expect(ids.has(quest)).toBe(true)
 })

 it("loads each hook with its condition and preserves its text and other conditions", () => {
   const hooks = Object.keys(mapping).map((id) =>
     line(id, "idle", { location_id: "loc-harbor-docks", time: "dusk" }),
   )
   const ambient = line("harbor11-ambient-01", "greeting", { location_id: "loc-harbor-docks" })
   const finale = line("harbor11-trail-84", "idle", { memory_flag: "chapter_2_complete" })
   const root = rootWith([...hooks, ambient, finale])
   const loaded = new Map(loadAuthoredDialogue({ contentRoot: root }).map((d) => [d.id, d]))
   for (const hook of hooks) {
     expect(loaded.get(hook.id)).toEqual({
       ...hook,
       conditions: { ...hook.conditions, hide_when_quest_complete: mapping[hook.id] },
     })
   }
   expect(loaded.get(ambient.id)).toEqual(ambient)
   expect(loaded.get(finale.id)).toEqual(finale)
 })

 it("shows and hides all Harbor hooks through the quest pack without changing unrelated lines", () => {
   const hooks = Object.keys(mapping).map((id) => ({
     ...line(id, "greeting"),
     npc_id: "ysra-venn",
   }))
   const ambient = { ...line("harbor11-ambient-01", "greeting"), npc_id: "ysra-venn" }
   const pack = loadQuestPack({ contentRoot: rootWith([...hooks, ambient]) })
   const npcId = authoredNpcId("ysra-venn")
   const select = (memory: StoryMemory) =>
     pack
       .dialogueFor({ memory, npcId, presentNpcIds: [npcId], context: "greeting" })
       .filter((d) => d.id.startsWith("harbor11-"))
       .map((d) => d.id)

   expect(select(oldSave())).toEqual([...Object.keys(mapping), ambient.id])
   for (const quest of new Set(Object.values(mapping))) {
     const memory = {
       ...oldSave(),
       questProgress: [{ questId: pack.defById(quest)!.id, status: "complete" }],
     } as unknown as StoryMemory
     expect(select(memory)).toEqual([
       ...Object.keys(mapping).filter((id) => mapping[id] !== quest),
       ambient.id,
     ])
   }
 })

 it("lets an inline condition override the default", () => {
   const root = rootWith([
     line("harbor11-hook-50", "greeting", { hide_when_quest_complete: "q-harbor-letters-never-sent" }),
     line("harbor11-hook-51", "idle", { hide_when_quest_complete: null }),
   ])
   const loaded = new Map(loadAuthoredDialogue({ contentRoot: root }).map((d) => [d.id, d]))
   expect(loaded.get("harbor11-hook-50")?.conditions?.hide_when_quest_complete).toBe(
     "q-harbor-letters-never-sent",
   )
   expect(loaded.get("harbor11-hook-51")?.conditions?.hide_when_quest_complete).toBeNull()
 })
})
