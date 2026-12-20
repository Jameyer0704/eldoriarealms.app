"use client"

import type { ReactNode } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { jargonTip } from "@/lib/game/jargon-tooltips"

const GLOSSARY: Record<string, string> = {
  Cantrip: "A small spell you can cast again and again without using a spell slot—your magical basics.",
  "1st level": "A stronger spell that uses one of your limited spell slots for the day.",
  "Ability scores": "The six numbers (Strength, Dexterity, etc.) that define what you're good at.",
  "Armor class": "How hard you are to hit in combat—like your dodge score.",
  Proficiency: "A bonus you add to skills you're trained in; it grows as you level up.",
  Spellcaster: "A class that learns spells instead of only weapon strikes.",
  Background: "Your past life—it adds a skill bonus and how NPCs recognize you.",
  Alignment: "Your moral vibe in the story—here we use Kind, Balanced, or Ruthless hearts.",
  "Spell slot": "A daily charge for your bigger spells; cantrips don't spend slots.",
  DC: "Difficulty Class—the number a roll must meet to succeed.",
  modifier: "The bonus or penalty added to the d20 from your ability score and training.",
}

export function DndTerm({ term, children }: { term: keyof typeof GLOSSARY | string; children: ReactNode }) {
  const tip = GLOSSARY[term] ?? jargonTip(term)
  if (!tip) return <>{children}</>

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="border-b border-dotted border-primary/35 cursor-help">{children}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs leading-relaxed">{tip}</TooltipContent>
    </Tooltip>
  )
}