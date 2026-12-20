import { guestHowToPlayLimitCopy } from "@/lib/game/guest-limit-copy"

export interface QuickReferenceSection {
  id: "turn" | "dice" | "journal" | "coop"
  title: string
  paragraphs: readonly string[]
}

export const QUICK_REFERENCE: readonly QuickReferenceSection[] = [
  {
    id: "turn",
    title: "Playing Your Turn",
    paragraphs: [
      "Type what you do in the box at the bottom, then send it. You can also tap a suggested choice when the scene offers one.",
      "Suggested choices sit with the other play controls. Tap one to send that action, or ignore them and write your own.",
      "The Approach row sets the mood of this beat: Bold, Charming, Cautious, Tender, or Witty. Tap the same pill again to clear it.",
    ],
  },
  {
    id: "dice",
    title: "Dice & Skill Checks",
    paragraphs: [
      "You roll when the story asks. A roll banner appears above the action box with the d20 result.",
      "A high total helps. A low total changes the scene. You do not roll for every sentence. Open Story if you want to reread the last beat.",
    ],
  },
  {
    id: "journal",
    title: "Story, Map & Quests",
    paragraphs: [
      "Story opens the narration so you can read what just happened. Map shows where you are and where you can go.",
      "Quests lists the goals the story has named. Open it from the play controls when you want the next step in one place.",
    ],
  },
  {
    id: "coop",
    title: "Guest turns & saving",
    paragraphs: [
      guestHowToPlayLimitCopy(),
      "A turn is one action you send. When the guest turns are gone, save the tale with a free account to keep playing.",
    ],
  },
]
