import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { MILESTONE_IDS } from "@/lib/game/milestones"
import {
  HERO_BADGE_RANK,
  HERO_CARD_HEIGHT,
  HERO_CARD_PUBLIC_HOST,
  HERO_CARD_PUBLIC_URL,
  HERO_CARD_WIDTH,
  buildHeroCardData,
  heroCardShareText,
  heroCardSvg,
  publicCardLine,
} from "@/lib/game/hero-card"

describe("publicCardLine", () => {
  it("keeps a short fantasy line and clips with an ellipsis", () => {
    expect(publicCardLine("  Miri   Vale ")).toBe("Miri Vale")
    expect(publicCardLine("Rain on the square.\n[CHOICES]\nRun")).toBe("Rain on the square.")
    expect(publicCardLine("word ".repeat(40), 40)?.endsWith("…")).toBe(true)
  })

  it("drops lines that are not safe to share", () => {
    expect(publicCardLine("a mature tale")).toBeNull()
    expect(publicCardLine("NSFW scene")).toBeNull()
    expect(publicCardLine("clearly 21+ hero")).toBeNull()
    expect(publicCardLine("18+ only")).toBeNull()
    expect(publicCardLine("an adult vow")).toBeNull()
    expect(publicCardLine("lookVibe: velvet")).toBeNull()
    expect(publicCardLine("She smiled.")).toBe("She smiled.")
  })
})

describe("buildHeroCardData", () => {
  it("ranks every milestone id once and picks the highest unlocked badge", () => {
    expect(new Set(HERO_BADGE_RANK)).toEqual(new Set(MILESTONE_IDS))
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.starterScenarioId = "sunken-court"
    const events = Array.from({ length: 10 }, () => ({ event_type: "player_action" as const }))
    const data = buildHeroCardData({
      characterName: "Mira",
      race: "Elf",
      className: "Wizard",
      level: 3,
      sessionName: "Tide Ledger",
      memory,
      events,
      streakDays: 0,
    })
    expect(data.heroName).toBe("Mira")
    expect(data.race).toBe("Elf")
    expect(data.className).toBe("Wizard")
    expect(data.level).toBe(3)
    expect(data.campaignTitle).toBe("Tide Ledger")
    expect(data.realmTitle).toBe("The Sunken Court")
    expect(data.turnsPlayed).toBe(10)
    expect(data.companionCount).toBe(0)
    expect(data.badgeTitle).toBe("Chronicler")
    expect(data.footerUrl).toBe(HERO_CARD_PUBLIC_URL)
    expect(heroCardShareText(data)).toContain("Chronicler")
    expect(heroCardShareText(data)).toContain(HERO_CARD_PUBLIC_HOST)
    expect(heroCardShareText(data)).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
  })

  it("falls back when names are empty and ignores a spicy session title", () => {
    const data = buildHeroCardData({
      characterName: "  ",
      race: null,
      className: null,
      level: Number.NaN,
      sessionName: "a mature tale",
      memory: null,
      events: [],
      streakDays: 0,
    })
    expect(data.heroName).toBe("Adventurer")
    expect(data.campaignTitle).toBe("Adventure")
    expect(data.realmTitle).toBe("Eldoria")
    expect(data.level).toBe(1)
    expect(data.turnsPlayed).toBe(0)
    expect(data.badgeTitle).toBeNull()
    expect(data.companionCount).toBe(0)
  })

  it("counts only recruited companions and uses a custom setting label", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "story-first" })
    memory.companions = memory.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true } : c,
    )
    memory.customWorld = { settingId: "cozy-village", companionId: "warm-innkeeper" }
    const data = buildHeroCardData({
      characterName: "Rowan",
      race: "Human",
      className: "Bard",
      level: 99,
      sessionName: "Supper",
      memory,
      events: [{ event_type: "player_action" }],
      streakDays: 3,
    })
    expect(data.level).toBe(20)
    expect(data.companionCount).toBe(1)
    expect(data.realmTitle).toBe("Cozy Village")
    expect(data.badgeTitle).toBe("Flame Keeper")
    expect(data.turnsPlayed).toBe(1)
  })
})

describe("heroCardSvg", () => {
  it("is a 1080 by 1350 document with the wordmark and no foreign art", () => {
    const data = buildHeroCardData({
      characterName: "Mira",
      race: "Elf",
      className: "Wizard",
      level: 1,
      sessionName: "Tide",
      memory: null,
      events: [],
      streakDays: 0,
    })
    const svg = heroCardSvg(data)
    expect(HERO_CARD_WIDTH).toBe(1080)
    expect(HERO_CARD_HEIGHT).toBe(1350)
    expect(svg).toContain(`width="${HERO_CARD_WIDTH}"`)
    expect(svg).toContain(`height="${HERO_CARD_HEIGHT}"`)
    expect(svg).toContain("ELDORIA")
    expect(svg).toContain(HERO_CARD_PUBLIC_HOST)
    expect(svg).toContain("The tale is just beginning.")
    expect(svg).not.toMatch(/<img|foreignObject|lookVibe|formatGender|formatAppearance/i)
    expect(svg).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    const escaped = heroCardSvg({ ...data, heroName: `Tom & <Jen>`, campaignTitle: `A "B"`, realmTitle: `C & "D"` })
    expect(escaped).toContain("Tom &amp; &lt;Jen&gt;")
    expect(escaped).toContain("A &quot;B&quot;")
    expect(escaped).toContain("C &amp; &quot;D&quot;")
    expect(escaped).not.toContain("<Jen>")
    expect(escaped).not.toContain(`"B"`)
  })

  it("does not throw when companions or events are missing", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const broken = { ...memory, companions: undefined } as unknown as typeof memory
    expect(() =>
      buildHeroCardData({
        characterName: null,
        race: null,
        className: null,
        level: 1,
        sessionName: `Tom & "Jen"`,
        memory: broken,
        events: undefined as unknown as [],
        streakDays: 0,
      }),
    ).not.toThrow()
    const data = buildHeroCardData({
      characterName: null,
      race: null,
      className: null,
      level: 1,
      sessionName: `Tom & "Jen"`,
      memory: broken,
      events: undefined as unknown as [],
      streakDays: 0,
    })
    expect(data.companionCount).toBe(0)
    expect(data.campaignTitle).toBe(`Tom & "Jen"`)
    expect(publicCardLine(undefined as unknown as string)).toBeNull()
    const svg = heroCardSvg(data)
    expect(svg).toContain("Tom &amp; &quot;Jen&quot;")
    expect(svg).not.toContain(`"Jen"`)
  })
})