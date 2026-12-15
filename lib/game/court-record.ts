import { isTideComplete, type TideSave } from "./tideglass"

// One bounded checkpoint per solo voyage. Neither draft copy nor player text is a save key.
export type CourtRecord = {
  version: 1
  voyage: string
  finch?: { path: "town" | "bond"; delivered: boolean }
} & (
  | { stage: "invited" | "deferred" | "postscript" | "clock"; route?: never }
  | { stage: "held" | "spent" | "answered"; route: "stairs" | "ferry" }
)

export function beginCourt(save: TideSave): CourtRecord {
  return { version: 1, voyage: save.moves.join("."), stage: "invited" }
}

export function readCourtRecord(raw: unknown, save?: TideSave): CourtRecord | undefined {
  if (!save || !isTideComplete(save) || !raw || typeof raw !== "object" || Array.isArray(raw))
    return
  const { version, voyage, stage, route, finch } = raw as Record<string, unknown>
  if (version !== 1 || voyage !== save.moves.join(".")) return
  if (finch !== undefined && stage !== "spent" && stage !== "answered") return
  if (stage === "invited" || stage === "deferred" || stage === "postscript" || stage === "clock") {
    if (route === undefined) return { version, voyage, stage }
  } else if (stage === "held" || stage === "spent" || stage === "answered") {
    if (route !== "stairs" && route !== "ferry") return
    if (finch === undefined) return { version, voyage, stage, route }
    if (!finch || typeof finch !== "object" || Array.isArray(finch)) return
    const { path, delivered } = finch as Record<string, unknown>
    if ((path === "town" || path === "bond") && typeof delivered === "boolean")
      return { version, voyage, stage, route, finch: { path, delivered } }
  }
}
