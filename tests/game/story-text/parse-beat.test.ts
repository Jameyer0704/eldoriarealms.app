import { describe, expect, it } from "vitest"
import { parseStakedChoice } from "@/lib/game/dm-choices"
import { parseStoryBeat } from "@/lib/game/story-text/parse-beat"

describe("parseStoryBeat", () => {
  it("splits on blank lines into paragraph blocks", () => {
    const blocks = parseStoryBeat("First line.\n\nSecond line.")
    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toEqual({ kind: "paragraph", text: "First line." })
    expect(blocks[1]).toEqual({ kind: "paragraph", text: "Second line." })
  })

  it("parses attributed dialogue from speech tags", () => {
    const blocks = parseStoryBeat(`"You kept it," Ysra says.`)
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.kind).toBe("dialogue")
    if (blocks[0]?.kind !== "dialogue") return
    expect(blocks[0].speaker).toBe("Ysra")
    expect(blocks[0].text).toBe("You kept it")
    expect(blocks[0].text).not.toContain('"')
  })

  it("turns long paragraphs into detail with short summary", () => {
    const long = `${"Word ".repeat(80).trim()}. And more follows here.`
    expect(long.length).toBeGreaterThan(400)
    const blocks = parseStoryBeat(long)
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.kind).toBe("detail")
    if (blocks[0]?.kind !== "detail") return
    expect(blocks[0].summary.length).toBeLessThanOrEqual(90)
  })

  it("folds the ninth block into a detail block", () => {
    const chunks = Array.from({ length: 9 }, (_, i) => `Paragraph ${i + 1}.`)
    const blocks = parseStoryBeat(chunks.join("\n\n"))
    expect(blocks.length).toBeLessThanOrEqual(9)
    expect(blocks.length).toBe(8)
    expect(blocks.some((b) => b.kind === "detail")).toBe(true)
    const detail = blocks.find((b) => b.kind === "detail")
    expect(detail?.kind === "detail" && detail.body).toContain("Paragraph 8")
  })

  it("strips a trailing [CHOICES] block", () => {
    const blocks = parseStoryBeat("Scene text.\n\n[CHOICES]\n1. Go left")
    expect(blocks).toHaveLength(1)
    expect(blocks[0]).toEqual({ kind: "paragraph", text: "Scene text." })
  })

  it("keeps untagged choices at stake null via dm-choices", () => {
    expect(parseStakedChoice("Ask what she meant", 0).stake).toBeNull()
  })

  it("rejects pronoun speaker labels and carries the last named speaker forward", () => {
    const blocks = parseStoryBeat(
      [
        'Orren Vale: "The lens showed them sinking."',
        '"They are moving," she says.',
        'He: "Stay by the rail."',
        '"Hold the ferry," they asks.',
        'you: "Wait."',
        'it: "Listen."',
      ].join("\n\n"),
    )
    expect(blocks.map((block) => (block.kind === "dialogue" ? block.speaker : null))).toEqual([
      "Orren Vale",
      "Orren Vale",
      "Orren Vale",
      "Orren Vale",
      "Orren Vale",
      "Orren Vale",
    ])
  })

  it("leaves a pronoun-only line unattributed when the beat has no named speaker", () => {
    const blocks = parseStoryBeat('"Last ferry," she says.\n\nHe: "Not yet."')
    expect(blocks[0]).toMatchObject({ kind: "dialogue", speaker: null })
    expect(blocks[1]).toMatchObject({ kind: "dialogue", speaker: null })
  })
})