import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { BondsPanel } from "@/components/bonds/bonds-panel"
import { MilestoneCard } from "@/components/bonds/milestone-card"
import { stageLabel } from "@/lib/game/bonds"
import { affinityWord, tensionWord, trustWord } from "@/lib/game/bonds/meter-words"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("bonds panel markup", () => {
  it("shows words-only bond copy and stage labels", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) =>
      n.id === "ysra_venn"
        ? {
            ...n,
            name: "Ysra Venn",
            role: "Captain",
            romanceable: true,
            affection: 3,
            trust: 2,
            tension: 0,
            stage: "friend" as const,
            metTurns: 2,
          }
        : n,
    )
    memory.npcs.push({
      id: "cael_maren",
      name: "Lord Cael Maren",
      role: "Heir",
      voice: "elegant",
      want: "Keep the manor",
      secret: "Proud",
      gender: "man",
      romanceable: true,
      affection: 4,
      trust: 3,
      tension: 1,
      disposition: "wary",
      lastSeen: "Manor",
      stage: "spark",
      metTurns: 3,
    })
    const stages = [
      ["stranger", "stranger"],
      ["acquaintance", "acquaintance"],
      ["confidant", "confidant"],
      ["beloved", "beloved"],
    ] as const
    for (const [id, stage] of stages) {
      memory.npcs.push({
        id: `stage_${id}`,
        name: `Stage ${stage}`,
        role: "Tester",
        voice: "quiet",
        want: "test",
        secret: "test",
        gender: "enby",
        romanceable: true,
        affection: 4,
        trust: 3,
        tension: 1,
        disposition: "curious",
        lastSeen: "Quay",
        stage,
        metTurns: 2,
      })
    }
    memory.npcs.push({
      id: "declined_1",
      name: "Close Friend Sample",
      role: "Tester",
      voice: "quiet",
      want: "test",
      secret: "test",
      gender: "woman",
      romanceable: true,
      affection: 3,
      trust: 2,
      tension: 0,
      disposition: "kind",
      lastSeen: "Quay",
      stage: "friend",
      romanceDeclined: true,
      metTurns: 2,
    })

    const emptyMarkup = renderToStaticMarkup(
      <BondsPanel memory={createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })} />,
    )
    expect(emptyMarkup).toContain("No one has taken your measure yet.")

    const markup = renderToStaticMarkup(<BondsPanel memory={memory} />)
    expect(markup).toContain("Bonds")
    expect(markup).toContain("Close friend")
    expect(markup).toContain(stageLabel("stranger"))
    expect(markup).toContain(stageLabel("acquaintance"))
    expect(markup).toContain(stageLabel("friend"))
    expect(markup).toContain(stageLabel("spark"))
    expect(markup).toContain(stageLabel("confidant"))
    expect(markup).toContain(stageLabel("beloved"))
    expect(markup).toContain(`Affinity · ${affinityWord(3)}`)
    expect(markup).toContain(`Trust · ${trustWord(2)}`)
    expect(markup).toContain(`Tension · ${tensionWord(1)}`)
    expect(markup).toContain("Lord Cael Maren")
    expect(markup).not.toMatch(/>\s*[0-9]{1,2}\s*</)
    expect(markup).not.toMatch(/mature|nsfw|18\+|21\+/i)
  })

  it("renders milestone inline without dialog role", () => {
    const markup = renderToStaticMarkup(<MilestoneCard npcName="Ysra Venn" />)
    expect(markup).toContain("A moment with")
    expect(markup).toContain("Lean in")
    expect(markup).toContain("Not yet")
    expect(markup).toContain("Keep this a friendship")
    expect(markup).not.toMatch(/role="dialog"/)
  })
})