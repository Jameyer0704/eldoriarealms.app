import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { RULES_GLOSSARY, CREATOR_CLASS_HELP, CREATOR_RACE_HELP } from "@/lib/game/content/rules-glossary"
import { allLearnCopyBlocks, RIVERVALE_TUTORIAL_QUEST } from "@/lib/world2d/tutorial"

const MATURE = /mature|nsfw|sex|nude|erotic|bdsm|porn/i

function learnSourceFiles(): string[] {
  return [
    "lib/world2d/tutorial",
    "lib/game/content/rules-glossary",
    "components/game/onboarding",
  ].flatMap((dir) => {
    const abs = path.join(process.cwd(), dir)
    return readdirSync(abs).map((name) => path.join(dir, name))
  })
}

describe("learn copy stays PG-13", () => {
  it("keeps glossary, creator help, and tutorial text PG-13", () => {
    const blob = [
      ...RULES_GLOSSARY.map((entry) => `${entry.term} ${entry.short} ${entry.body}`),
      ...CREATOR_RACE_HELP.map((row) => `${row.name} ${row.blurb}`),
      ...CREATOR_CLASS_HELP.map((row) => `${row.name} ${row.blurb}`),
      ...allLearnCopyBlocks(),
      RIVERVALE_TUTORIAL_QUEST.summary,
      ...RIVERVALE_TUTORIAL_QUEST.steps.map((step) => `${step.title} ${step.journalText}`),
    ].join("\n")
    expect(blob).not.toMatch(MATURE)
  })

  it("does not import Phaser in learn logic modules", () => {
    for (const rel of learnSourceFiles()) {
      if (!/\.(ts|tsx)$/.test(rel)) continue
      const src = readFileSync(path.join(process.cwd(), rel), "utf8")
      expect(src, rel).not.toMatch(/from ["']phaser["']/)
    }
  })
})
