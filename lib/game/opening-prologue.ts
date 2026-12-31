/** Opening beat constraints injected into the DM system prompt. */
export const OPENING_DM_WORD_CAP =
  "OPENING CHAPTER: Write 2 to 3 short paragraphs, 70–110 words. Second person, present tense, sensory detail, no \"as you\" ticks. The first two sentences put the hero in immediate trouble or an urgent invitation at the current story location. One named NPC speaks one quoted line in their authored voice. End with [CHOICES] and exactly 3 distinct actions, each tagged risk:, heart: or wit:, plus a look A skill tag such as [Persuasion · DC 12], grounded in this scene. Omit [CHOICES] only on rolls. Do not write the hero's dialogue. Do not decide the hero's feelings."

export const OPENING_FALLBACK_NARRATION = `The door of the Tarnished Flagon slams shut behind you. Rain needles the square, and a hooded stranger slides a sealed letter across the bar — your name, in a hand you have never seen.

The stranger: "They are already outside. Leave with me, or Rivervale burns at dusk."

A shout rolls down the street. The innkeeper's hand freezes on a mug.

[CHOICES]
heart: Take the letter and follow the stranger into the rain [Persuasion · DC 12]
wit: Stay and warn the innkeeper before the door opens [Insight · DC 12]
risk: Slip out the back and see who is waiting in the square [Stealth · DC 13]`