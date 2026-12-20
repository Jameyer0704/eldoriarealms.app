import { expect } from "vitest"
import type { DialogueRecord, QuestRecord } from "@/lib/content/authored"

const REQUIRED_GEO_BLOCK = ["SD", "OH", "IA"] as const

type LegalGateCarrier = {
  text_only?: boolean
  characters_min_age?: number
  explicit_cadence?: { max_share_of_turns?: number }
  geo_block?: string[]
  fallback_when_geo_blocked?: string
  explicit_geo_block?: string[]
  explicit_fallback_when_geo_blocked?: string
}

function assertMatureLegalGates(record: LegalGateCarrier, label: string) {
  expect(record.text_only, `${label} text_only`).toBe(true)
  expect(record.characters_min_age, `${label} characters_min_age`).toBe(21)
  const cadence = record.explicit_cadence?.max_share_of_turns
  expect(cadence, `${label} explicit_cadence`).toBeDefined()
  expect(cadence, `${label} explicit_cadence max_share`).toBeLessThanOrEqual(0.1)

  const geo = record.geo_block ?? record.explicit_geo_block
  const geoFallback =
    record.fallback_when_geo_blocked ?? record.explicit_fallback_when_geo_blocked
  if (geo) {
    expect(geo, `${label} geo_block`).toEqual([...REQUIRED_GEO_BLOCK])
    expect(geoFallback, `${label} geo fallback`).toBeTruthy()
  }
}

export function assertMatureDialogueLegalGates(dialogue: DialogueRecord[]) {
  for (const record of dialogue.filter((row) => row.rating === "mature")) {
    assertMatureLegalGates(record, `dialogue "${record.id}"`)
    if (record.conditions?.heat_level === "explicit") {
      expect(record.geo_block, `dialogue "${record.id}" explicit geo_block`).toEqual([
        ...REQUIRED_GEO_BLOCK,
      ])
      expect(record.fallback_when_geo_blocked).toBeTruthy()
    }
  }
}

export function assertQuestMatureVariantLegalGates(quests: QuestRecord[]) {
  for (const quest of quests) {
    for (const step of quest.steps) {
      const variant = step.mature_variant
      if (!variant || variant.rating !== "mature") continue
      assertMatureLegalGates(variant, `quest "${quest.id}" step "${step.id}" mature_variant`)
      expect(variant.explicit_geo_block).toEqual([...REQUIRED_GEO_BLOCK])
      expect(variant.explicit_fallback_when_geo_blocked).toBeTruthy()
    }
  }
}