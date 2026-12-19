import { describe, expect, it } from "vitest"
import { parseQuestTags, stripQuestTags } from "@/lib/game/quests/parse-quest-tags"
import { parseRumourTags, stripRumourTags } from "@/lib/game/rumours/parse-rumour-tags"
import { parseBeatTags, stripBeatTags } from "@/lib/game/story-beats/parse-beat-tags"

describe("quest tag parsers", () => {
  it("parses and strips quest tags", () => {
    const raw = "The list fades. [QUEST: q_names_that_fade | sign_list] Done."
    expect(parseQuestTags(raw)).toEqual([{ questId: "q_names_that_fade", stepId: "sign_list" }])
    expect(stripQuestTags(raw)).toBe("The list fades. Done.")
    expect(parseQuestTags("[QUEST: unknown | x]")).toEqual([{ questId: "unknown", stepId: "x" }])
  })

  it("parses and strips rumour and beat tags", () => {
    const rumour = "Hear this [RUMOUR: r_erased_names] now"
    expect(parseRumourTags(rumour)).toEqual(["r_erased_names"])
    expect(stripRumourTags(rumour)).toBe("Hear this now")

    const beat = "Signed [BEAT: beat_opening_signed] ok"
    expect(parseBeatTags(beat)).toEqual(["beat_opening_signed"])
    expect(stripBeatTags(beat)).toBe("Signed ok")
  })
})