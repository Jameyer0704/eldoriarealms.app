"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dice6, Shield, Heart, Swords, Moon, Sun } from "lucide-react"

const RULES_SECTIONS = [
  {
    id: "ability-checks",
    icon: Dice6,
    title: "Ability Checks & DCs",
    content: [
      "Roll a d20, add your ability modifier (and proficiency bonus if proficient), compare against a Difficulty Class (DC).",
      "DC 5 = Very Easy · DC 10 = Easy · DC 15 = Medium · DC 20 = Hard · DC 25 = Very Hard · DC 30 = Near Impossible",
      "Your DM sets the DC based on the task. Succeed at or above the DC and the action works.",
    ],
  },
  {
    id: "advantage",
    icon: Dice6,
    title: "Advantage & Disadvantage",
    content: [
      "Advantage: roll two d20s, take the higher result.",
      "Disadvantage: roll two d20s, take the lower result.",
      "If you have both advantage and disadvantage they cancel out — roll one die as normal.",
    ],
  },
  {
    id: "combat",
    icon: Swords,
    title: "Combat Basics",
    content: [
      "Initiative: everyone rolls d20 + DEX modifier. Highest goes first.",
      "On your turn you get one Action (Attack, Cast a Spell, Dash, Disengage, Dodge, Help, Hide…) and one Bonus Action if a feature grants it.",
      "Movement: you can move up to your Speed (usually 30 ft) each turn, split before and after your action.",
      "Attack roll: d20 + ability modifier + proficiency bonus vs target AC. On a hit, roll damage.",
      "Critical Hit: rolling a natural 20 always hits and you roll all damage dice twice.",
    ],
  },
  {
    id: "armor-class",
    icon: Shield,
    title: "Armor Class",
    content: [
      "Armor Class (AC) measures how hard you are to hit. Attackers must meet or beat your AC.",
      "No armor: AC = 10 + DEX modifier.",
      "Light armor: AC = armor base + DEX modifier (no cap).",
      "Medium armor: AC = armor base + DEX modifier (max +2).",
      "Heavy armor: fixed AC value, no DEX added.",
      "A shield adds +2 AC regardless of armor type.",
    ],
  },
  {
    id: "rest",
    icon: Moon,
    title: "Resting",
    content: [
      "Short Rest (1 hour): spend Hit Dice to recover HP. Roll a Hit Die + CON modifier per die spent. Some class features recharge on a short rest.",
      "Long Rest (8 hours): regain all HP and all Hit Dice up to half your maximum. Most spell slots and many abilities recharge. Can only benefit from one long rest per 24 hours.",
    ],
  },
  {
    id: "death-saves",
    icon: Heart,
    title: "Death Saving Throws",
    content: [
      "At 0 HP you fall unconscious and begin making Death Saving Throws each turn.",
      "Roll d20 (no modifiers). 10 or higher = success. 9 or lower = failure.",
      "3 successes: you stabilise and stop making saves.",
      "3 failures: your character dies.",
      "A natural 20 = regain 1 HP and wake up.",
      "A natural 1 = counts as 2 failures.",
      "Taking any damage while at 0 HP counts as 1 failure. A critical hit counts as 2.",
    ],
  },
  {
    id: "leveling",
    icon: Sun,
    title: "Leveling Up",
    content: [
      "Gain XP by defeating enemies, completing quests, and roleplaying key moments.",
      "When you reach an XP threshold you level up: roll or take the average of your Hit Die + CON modifier to gain HP.",
      "At levels 4, 8, 12, 16, and 19 you gain an Ability Score Improvement: increase one score by 2, or two scores by 1 each.",
      "Higher levels unlock more powerful class features, spell slots, and attacks.",
    ],
  },
] as const

interface RulesReferenceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RulesReferenceDialog({ open, onOpenChange }: RulesReferenceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85dvh] flex flex-col p-0">
        <DialogHeader className="px-5 pt-5 pb-3 shrink-0">
          <DialogTitle className="font-display text-lg flex items-center gap-2">
            <Dice6 className="size-5 text-primary" />
            D&D Rules Reference
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-5 pb-5 space-y-5">
            {RULES_SECTIONS.map((section, i) => {
              const Icon = section.icon
              return (
                <div key={section.id}>
                  {i > 0 && <Separator className="mb-5" />}
                  <div className="flex items-center gap-2 mb-2.5">
                    <div className="size-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="size-3.5 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold font-display">{section.title}</h3>
                  </div>
                  <ul className="space-y-1.5">
                    {section.content.map((line, j) => (
                      <li key={j} className="text-xs text-muted-foreground leading-relaxed flex gap-2">
                        <span className="text-primary/40 shrink-0 mt-0.5">•</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}

            <Separator />
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge variant="outline" className="text-[10px]">Eldoria uses D&D 5e SRD rules</Badge>
              <Badge variant="outline" className="text-[10px]">The DM adapts rules to the story</Badge>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
