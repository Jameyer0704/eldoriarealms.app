import { arrivalAt, portForLocation } from "@/lib/game/arrival"
import * as portOpeningModule from "@/lib/game/port-openings"
import { portOpenings, type HarborPort } from "@/lib/game/port-openings"

type OpeningChoiceExport = (openingId: string) => readonly string[] | null | undefined

function exportedOpeningChoices(): OpeningChoiceExport | null {
  const candidate = (portOpeningModule as { getOpeningChoices?: OpeningChoiceExport }).getOpeningChoices
  return typeof candidate === "function" ? candidate : null
}

function cleanChoices(choices: readonly string[] | null | undefined): string[] {
  if (!choices) return []
  return choices.map((choice) => choice.trim()).filter(Boolean).slice(0, 4)
}

/** Turn-0 ideas. Prefer the travel export when it exists; otherwise read authored fields. */
export function readOpeningChoices(locationOrPort: string | null | undefined): string[] {
  if (!locationOrPort?.trim()) return []
  const key = locationOrPort.trim()
  const port = (key in portOpenings ? key : portForLocation(key)) as HarborPort | undefined
  const exported = exportedOpeningChoices()
  if (exported) {
    for (const id of [key, port, arrivalAt(key)?.location]) {
      if (!id) continue
      const choices = cleanChoices(exported(id))
      if (choices.length >= 2) return choices
    }
  }
  if (port) return [...portOpenings[port].ideas]
  return [...(arrivalAt(key)?.ideas ?? [])]
}
