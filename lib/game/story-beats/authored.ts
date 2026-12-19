import type { StoryBeatDef } from "@/lib/game/story-beats/types"

export const AUTHORED_STORY_BEATS: StoryBeatDef[] = [
  {
    id: "beat_opening_signed",
    title: "The fading list",
    text: "You signed the ferry list and watched twelve names fade.",
  },
  {
    id: "beat_trust_ysra",
    title: "Ysra takes the register",
    text: "You chose: Ysra",
  },
  {
    id: "beat_trust_orren",
    title: "Orren takes the register",
    text: "You chose: Orren",
  },
  {
    id: "beat_archive",
    title: "The reading room",
    text: "The Salt Archive still holds a copy the court missed.",
  },
  {
    id: "beat_cael",
    title: "Maren Manor",
    text: "Lord Cael Maren answered, and the house listened.",
  },
  {
    id: "beat_court",
    title: "What you did with the proof",
    text: "You chose: publish or trade",
  },
  {
    id: "beat_ysra_spark",
    title: "A moment with Ysra",
    text: "The cove kept what you decided.",
  },
  {
    id: "beat_orren_lens",
    title: "The dawn lens",
    text: "You put the dawn lens back in Orren's hand.",
  },
]

export function storyBeatDefById(id: string): StoryBeatDef | undefined {
  return AUTHORED_STORY_BEATS.find((b) => b.id === id)
}