import { describe, expect, it } from "vitest"
import { QUESTLINE_MAIN_QUESTS } from "@/lib/game/content/quests"
import { DEFAULT_QUEST_REGISTRIES } from "@/lib/game/content/quests/registries"
import {
  DM_QUEST_PROPOSAL_INSTRUCTION,
  parseDmQuestProposalTags,
  questNarratorContext,
  validateDmQuestProposal,
} from "@/lib/game/quests/dm-proposal"
import { pinQuest } from "@/lib/game/quests/journal-pin"
import { buildDmVolatileTail } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

const mechanics = {
  skillBlock: "  Persuasion: +4",
  classFeatures: "  - Spellcasting",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

describe("AI DM quest integration", () => {
  it("passes pinned quest state into narrator context", () => {
    const quest = QUESTLINE_MAIN_QUESTS[0]!
    const memory = pinQuest(
      {
        questProgress: [
          {
            questId: quest.id,
            status: "active",
            currentStepIds: [quest.startStepId],
            doneStepIds: [],
            branchChoices: {},
            updatedTurn: 1,
          },
        ],
      },
      quest.id,
    )
    const text = questNarratorContext(memory)
    expect(text).toContain(quest.title)
    expect(text.toLowerCase()).toMatch(/pin|track/)
  })

  it("includes quest narrator context in the DM volatile tail", () => {
    const quest = QUESTLINE_MAIN_QUESTS[0]!
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    Object.assign(
      memory,
      pinQuest(
        {
          questProgress: [
            {
              questId: quest.id,
              status: "active",
              currentStepIds: [quest.startStepId],
              doneStepIds: [],
              branchChoices: {},
              updatedTurn: 1,
            },
          ],
        },
        quest.id,
      ),
    )
    const tail = buildDmVolatileTail({
      mature: false,
      loveInterest: "anyone",
      memory,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "Harbor Docks",
      identityLine: "Hero",
      mechanics,
    })
    expect(tail).toContain(quest.title)
    expect(tail).toContain(DM_QUEST_PROPOSAL_INSTRUCTION)
  })

  it("accepts a schema-valid dynamic side quest and rejects unknown targets", () => {
    const valid = validateDmQuestProposal(
      {
        id: "dyn_salt_errand",
        title: "Salt on the Ledger",
        summary: "A clerk wants a quiet look at the salt market scales.",
        regionId: "harbor_estuary",
        locationId: "loc_salt_market",
        npcId: "ysra_venn",
        itemId: "i_salt_glass_bead",
        objective: "talk",
      },
      DEFAULT_QUEST_REGISTRIES,
    )
    expect(valid.ok).toBe(true)
    if (valid.ok) {
      expect(valid.quest.kind).toBe("world")
      expect(valid.quest.steps[0]?.locationId).toBe("loc_salt_market")
    }

    const invalid = validateDmQuestProposal(
      {
        id: "dyn_bad",
        title: "Nowhere",
        summary: "This should fail.",
        regionId: "harbor_estuary",
        locationId: "loc_not_real",
        npcId: "nobody",
        objective: "talk",
      },
      DEFAULT_QUEST_REGISTRIES,
    )
    expect(invalid.ok).toBe(false)
  })

  it("parses QUEST_PROPOSE tags from DM output", () => {
    const tags = parseDmQuestProposalTags(
      'The clerk waits. [QUEST_PROPOSE: {"id":"dyn_salt_errand","title":"Salt on the Ledger","summary":"Look at the scales.","regionId":"harbor_estuary","locationId":"loc_salt_market","npcId":"ysra_venn","objective":"talk"}]',
    )
    expect(tags).toHaveLength(1)
    expect((tags[0] as { id?: string } | undefined)?.id).toBe("dyn_salt_errand")
  })
})
