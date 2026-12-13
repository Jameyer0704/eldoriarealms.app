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
      "Tap a gold choice under the latest scene, or type what you do and send it.",
      "The Approach row sets the mood of this beat: Bold, Charming, Cautious, Tender, or Witty. Tap the same pill again to clear it.",
      "On story pages you host, Mark this turn offers one tap: Favorite, Plot twist, Hilarious, or Chills. Tap again to clear.",
      "In a party, wait until the bar says Your turn before you send.",
    ],
  },
  {
    id: "dice",
    title: "Dice & Skill Checks",
    paragraphs: [
      "You roll when the story asks. On a phone, open the menu, choose Tools, then Dice. On a wider screen, use the Dice button in the side menu.",
      "A banner shows the d20 face. A high face helps. A low face changes the scene. You do not roll for every sentence.",
    ],
  },
  {
    id: "journal",
    title: "Journal, Notes & Rewind",
    paragraphs: [
      "Tap the bookmark on a story page to keep it. Open the menu, then Hero, and find Journal. Saved holds 25 pages. Remove one there when it is full.",
      "Personal notes sit in that journal for the adventure owner. Only you can read them. They are not part of the story the party downloads.",
      "Rewind last turn is for a solo adventure you host. It undoes your last choice and the reply. It does not give a turn back. A party does not show it.",
    ],
  },
  {
    id: "coop",
    title: "Co-op & Exporting",
    paragraphs: [
      "Open the menu, then Party, and copy the join link. It starts with /join/ and your adventure id. Friends join free. The host spends the turns.",
      "On the Hero sheet, Download story book saves a text file. Download HTML Book saves a page you can open in a browser. Share Hero Card saves a picture of your hero. On a story page, Share saves a picture of that moment.",
    ],
  },
]