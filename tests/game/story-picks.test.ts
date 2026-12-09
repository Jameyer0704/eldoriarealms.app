import { describe, expect, it } from "vitest"
import { backgroundSkillBonuses, getStoryBackground } from "@/lib/game/story-picks"
import type { Player } from "@/lib/types"

describe("story picks", () => {
  it("applies noble persuasion bonus", () => {
    const player = { background: "Noble" } as Player
    const bonuses = backgroundSkillBonuses(
      { storyBackground: "noble", gender: "woman", pronouns: "she/her", hair: "A", eyes: "B", style: "C", archetypeTitle: "" },
      player,
    )
    expect(bonuses.Persuasion).toBe(2)
    expect(getStoryBackground("noble").effect).toContain("charm")
  })
})