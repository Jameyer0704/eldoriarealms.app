import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { slugFromSpeakerName } from "@/components/story/parse-story"
import type { StorySpeaker } from "@/components/story/types"

export function portraitSrcForSpeaker(speaker: StorySpeaker | null | undefined): string {
  if (!speaker?.name.trim()) return ""
  if (speaker.portraitSrc?.trim()) return speaker.portraitSrc.trim()
  return boardPortraitSrc(slugFromSpeakerName(speaker.name), "neutral")
}
