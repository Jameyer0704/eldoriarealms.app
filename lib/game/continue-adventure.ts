import { publicReturnLine } from "@/lib/game/dm-choices"

export interface ContinueAdventureInput {
  session: { id: string; name: string; status: string }
  characterName: string
  location: string
  portraitUrl: string | null
  portraitAssetKey: string | null
  questTitle: string | null
  turnCount: number
  streak: number
  returnLine?: string | null
  contentMode?: "standard" | "mature"
}

export interface ContinueAdventureView {
  sessionId: string
  sessionName: string
  characterName: string
  location: string
  portraitUrl: string | null
  portraitAssetKey: string | null
  questTitle: string | null
  turnCount: number
  streak: number
  returnLine: string | null
}

function finiteFloor(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.floor(n))
}

export function buildContinueAdventureView(input: ContinueAdventureInput): ContinueAdventureView | null {
  if (input.session.status === "finished") return null
  const characterName = input.characterName.trim()
  if (!characterName) return null

  const sessionName = input.session.name.trim() || "Adventure"
  const location = input.location.trim() || "Rivervale"
  const portraitUrl = input.portraitUrl?.trim() ? input.portraitUrl.trim() : null
  const portraitAssetKey =
    portraitUrl ? null : input.portraitAssetKey?.trim() ? input.portraitAssetKey.trim() : null

  return {
    sessionId: input.session.id,
    sessionName,
    characterName,
    location,
    portraitUrl,
    portraitAssetKey,
    questTitle: input.questTitle?.trim() ? input.questTitle.trim() : null,
    turnCount: finiteFloor(input.turnCount),
    streak: finiteFloor(input.streak),
    returnLine: publicReturnLine(input.returnLine, input.contentMode ?? "standard"),
  }
}