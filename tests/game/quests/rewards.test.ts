import { describe, expect, it } from "vitest"
import { questDefById } from "@/lib/game/quests/authored"
import { calculateQuestRewards, defaultRewardsForKind } from "@/lib/game/quests/rewards"

describe("quest reward calculation", () => {
  it("keeps authored xp/gold on library main quests", () => {
    const def = questDefById("q_rv_bridge_ledger")!
    const r = calculateQuestRewards(def)
    expect(r.xp).toBe(220)
    expect(r.gold).toBe(60)
    expect(r.items).toContain("i_rv_veiled_signet")
  })

  it("fills bands when xp omitted", () => {
    const def = questDefById("q_ysra_crossing")!
    const r = calculateQuestRewards(def)
    const band = defaultRewardsForKind("romance", def)
    expect(r.xp).toBe(band.xp)
  })
})