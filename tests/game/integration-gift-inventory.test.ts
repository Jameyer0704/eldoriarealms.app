import { describe, expect, it, vi } from "vitest"
import fs from "node:fs"
import path from "node:path"
import * as bonds from "@/lib/game/bonds"
import { applyGiftToNpc } from "@/lib/game/gift-flow"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("integration gift inventory", () => {
  it("giveStoryItem resolves properties.storyItemId", () => {
    const src = read("app/actions/inventory-actions.ts")
    expect(src).toMatch(/export async function giveStoryItem/)
    expect(src).toMatch(/storyItemId/)
    expect(src).toMatch(/readStoryItemId/)
    expect(src).toMatch(/applyGiftToNpc/)
  })

  it("uses real applyBondEvent for loved gifts", () => {
    const spy = vi.spyOn(bonds, "applyBondEvent")
    applyGiftToNpc({
      itemId: "i_pear_blossom_comb",
      npcId: "ysra_venn",
      memory: { clock: { day: 3, time: "dusk" } },
      bond: {
        npcId: "ysra_venn",
        meters: { affinity: 2, trust: 1, tension: 0 },
        stage: "friend",
        romanceable: true,
        giftsReceived: [],
        affinityFromGifts: 0,
      },
    })
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "gift_loved", npcId: "ysra_venn" }),
    )
    spy.mockRestore()
  })
})