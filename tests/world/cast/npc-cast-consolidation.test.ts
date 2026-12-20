import { describe, expect, it } from "vitest"
import { SAGE_CONTENT_NPC_ID_ALIASES, resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { CAST_LEAD_IDS, CAST_ROMANCE_LEADS } from "@/lib/world/cast/leads"
import {
  assertGenderDepthParity,
  assertAudienceParity,
} from "@/lib/world/cast/parity"
import { castPortraitWebPath } from "@/lib/world/cast/portraits"
import { romanceQuestIdsForLead } from "@/lib/world/cast/quest-links"
import {
  castNpcDefinitions,
  HARBOR_ROMANCE_CAST,
  npcDefinitionById,
} from "@/lib/world/npc-cast"

describe("npc-cast consolidation", () => {
  it("resolves every romance lead by canon id", () => {
    expect(assertAudienceParity(CAST_ROMANCE_LEADS)).toEqual([])
    for (const id of CAST_LEAD_IDS) {
      expect(npcDefinitionById(id)?.id).toBe(id)
    }
    expect(castNpcDefinitions().filter((n) => n.romanceable)).toHaveLength(25)
  })

  it("maps Sage content npc ids onto canon cast ids", () => {
    for (const [contentId, canonId] of Object.entries(SAGE_CONTENT_NPC_ID_ALIASES)) {
      expect(resolveCastNpcId(contentId)).toBe(canonId)
      expect(npcDefinitionById(contentId)?.id).toBe(canonId)
    }
    expect(npcDefinitionById("starfall-archivist-halden-thalas")?.name).toMatch(/Halden/)
  })

  it("exposes portrait paths using portrait-{slug}-{mood}.webp", () => {
    expect(castPortraitWebPath("lyra_silvergale", "neutral")).toBe(
      "/images/eldoria/cartoon/portraits/portrait-lyra-moonwhisper-neutral.webp",
    )
    expect(castPortraitWebPath("nerissa-tide", "warm")).toBe(
      "/images/eldoria/cartoon/portraits/portrait-nerissa-solis-warm.webp",
    )
    expect(castPortraitWebPath("miri_lark", "guarded")).toBe(
      "/images/eldoria/cartoon/portraits/portrait-miri-guarded.webp",
    )
  })

  it("links authored romance quests for Stream M leads", () => {
    expect(romanceQuestIdsForLead("ysra_venn")).toContain("q_ysra_crossing")
    expect(romanceQuestIdsForLead("kael_rivervale")).toContain("q_rv_kael_debt")
    expect(romanceQuestIdsForLead("lyra_silvergale")).toContain("q_sg_lyra_echoes")
  })

  it("keeps harbor batch rows aligned with consolidated registry", () => {
    expect(HARBOR_ROMANCE_CAST).toHaveLength(5)
    for (const row of HARBOR_ROMANCE_CAST) {
      expect(npcDefinitionById(row.id)?.name).toBe(row.name)
    }
  })

  it("asserts woman and man lead depth parity", () => {
    expect(assertGenderDepthParity(CAST_ROMANCE_LEADS)).toEqual([])
  })
})