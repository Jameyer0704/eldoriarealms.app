import { isTideComplete, type TideSave } from "./tideglass"

// One bounded checkpoint per solo voyage. Neither draft copy nor player text is a save key.
export type CourtRecord = {
  version: 1
  voyage: string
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
  const { version, voyage, stage, route } = raw as Record<string, unknown>
  if (version !== 1 || voyage !== save.moves.join(".")) return
  if (stage === "invited" || stage === "deferred" || stage === "postscript" || stage === "clock") {
    if (route === undefined) return { version, voyage, stage }
  } else if (stage === "held" || stage === "spent" || stage === "answered") {
    if (route === "stairs" || route === "ferry") return { version, voyage, stage, route }
  }
}
