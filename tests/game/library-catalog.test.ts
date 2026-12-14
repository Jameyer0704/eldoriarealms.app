import { describe, expect, it } from "vitest"
import { ITEMS } from "@/lib/content/items"
import { NPCS } from "@/lib/content/npcs"
import { QUESTS } from "@/lib/content/quests"
import { POWERS } from "@/lib/content/powers"
import { CANONICAL_LIBRARY_ITEMS } from "@/lib/content/items-canonical"
import {
  firstSixWords,
  libraryCatalogBanned,
  type LibraryRow,
} from "@/lib/content/library"

function collectRows(): LibraryRow[] {
  return [...ITEMS, ...NPCS, ...QUESTS, ...POWERS]
}

describe("library catalog", () => {
  it("meets minimum counts", () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(500)
    expect(CANONICAL_LIBRARY_ITEMS.length).toBe(58)
    expect(NPCS.length).toBe(40)
    expect(QUESTS.length).toBe(24)
    expect(POWERS.length).toBe(36)
  })

  it("keeps unique names, sensory ledes, and PG-13 copy", () => {
    const names = new Set<string>()
    const sensory = new Set<string>()
    const ledes = new Set<string>()
    const templated = /travelers call it/i

    for (const row of collectRows()) {
      expect(row.name.trim().length).toBeGreaterThan(0)
      expect(row.sensory.trim().length).toBeGreaterThan(0)
      expect(row.mechanical.trim().length).toBeGreaterThan(0)
      expect(row.sensory.length).toBeLessThanOrEqual(90)
      expect(row.mechanical.length).toBeLessThanOrEqual(80)
      expect(libraryCatalogBanned(row.name)).toBe(false)
      expect(libraryCatalogBanned(row.sensory)).toBe(false)
      expect(libraryCatalogBanned(row.mechanical)).toBe(false)
      expect(templated.test(row.sensory)).toBe(false)
      expect(row.sensory).not.toMatch(
        /A (weapon|armor|gear|supply|keepsake|relic) named|like a kept oath|without asking|Along the Ashbound/,
      )
      expect(/\s\d+$/.test(row.name), row.name).toBe(false)
      expect(names.has(row.name), `duplicate name ${row.name}`).toBe(false)
      expect(sensory.has(row.sensory), `duplicate sensory ${row.id}`).toBe(false)
      const lede = firstSixWords(row.sensory)
      expect(ledes.has(lede), `duplicate lede ${row.id}: ${lede}`).toBe(false)
      names.add(row.name)
      sensory.add(row.sensory)
      ledes.add(lede)
    }
  })

  it("gives every quest three objectives and every power a cost", () => {
    for (const quest of QUESTS) {
      expect(quest.objectives).toHaveLength(3)
      for (const o of quest.objectives) {
        expect(o.text.trim().length).toBeGreaterThan(0)
      }
    }
    for (const power of POWERS) {
      expect(power.cost.trim().length).toBeGreaterThan(0)
      expect(power.consequence.trim().length).toBeGreaterThan(0)
    }
  })
})