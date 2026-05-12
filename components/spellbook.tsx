"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { BookOpen, X, Sparkles, Zap } from "lucide-react"

interface SpellbookProps {
  spells: string[]
  characterClass: string
  onCastSpell?: (spell: string) => void
  onClose?: () => void
}

const SPELL_DETAILS: Record<string, { description: string; level: string; school: string }> = {
  // Cantrips
  "Fire Bolt": {
    description: "Hurl a mote of fire at a creature. 1d10 fire damage.",
    level: "Cantrip",
    school: "Evocation",
  },
  "Ray of Frost": {
    description: "A frigid beam strikes a creature. 1d8 cold damage, speed reduced.",
    level: "Cantrip",
    school: "Evocation",
  },
  "Mage Hand": {
    description: "Create a spectral hand to manipulate objects.",
    level: "Cantrip",
    school: "Conjuration",
  },
  Prestidigitation: { description: "Minor magical tricks and effects.", level: "Cantrip", school: "Transmutation" },
  Light: { description: "Touch an object to make it shed bright light.", level: "Cantrip", school: "Evocation" },
  "Minor Illusion": { description: "Create a sound or image of an object.", level: "Cantrip", school: "Illusion" },
  "Shocking Grasp": {
    description: "Lightning springs from your hand. 1d8 lightning damage.",
    level: "Cantrip",
    school: "Evocation",
  },
  "Chill Touch": {
    description: "Ghostly skeletal hand assails a creature. 1d8 necrotic damage.",
    level: "Cantrip",
    school: "Necromancy",
  },
  "Eldritch Blast": {
    description: "A beam of crackling energy. 1d10 force damage.",
    level: "Cantrip",
    school: "Evocation",
  },
  "Sacred Flame": {
    description: "Flame-like radiance descends. 1d8 radiant damage.",
    level: "Cantrip",
    school: "Evocation",
  },
  Guidance: {
    description: "Touch a creature to add 1d4 to one ability check.",
    level: "Cantrip",
    school: "Divination",
  },
  "Spare the Dying": {
    description: "Touch a creature to stabilize them at 0 HP.",
    level: "Cantrip",
    school: "Necromancy",
  },
  Thaumaturgy: { description: "Minor divine magical effects.", level: "Cantrip", school: "Transmutation" },
  "Toll the Dead": {
    description: "Point at a creature, they hear a dolorous bell. 1d8/1d12 necrotic.",
    level: "Cantrip",
    school: "Necromancy",
  },
  Druidcraft: { description: "Minor nature-based magical effects.", level: "Cantrip", school: "Transmutation" },
  "Produce Flame": {
    description: "A flame appears in your hand. 1d8 fire damage.",
    level: "Cantrip",
    school: "Conjuration",
  },
  Shillelagh: { description: "Imbue a club or staff with nature's power.", level: "Cantrip", school: "Transmutation" },
  "Thorn Whip": {
    description: "A vine-like whip lashes out. 1d6 piercing, pull target.",
    level: "Cantrip",
    school: "Transmutation",
  },
  "Vicious Mockery": {
    description: "Insults laced with magic. 1d4 psychic damage, disadvantage.",
    level: "Cantrip",
    school: "Enchantment",
  },
  "Acid Splash": { description: "Hurl a bubble of acid. 1d6 acid damage.", level: "Cantrip", school: "Conjuration" },
  "Dancing Lights": { description: "Create up to four torch-sized lights.", level: "Cantrip", school: "Evocation" },
  "Poison Spray": { description: "Puff of noxious gas. 1d12 poison damage.", level: "Cantrip", school: "Conjuration" },
  "True Strike": { description: "Gain advantage on your next attack.", level: "Cantrip", school: "Divination" },

  // Level 1 Spells
  "Magic Missile": {
    description: "Three darts of magical force. 1d4+1 each, auto-hit.",
    level: "1st",
    school: "Evocation",
  },
  Shield: { description: "Reaction: +5 AC until start of next turn.", level: "1st", school: "Abjuration" },
  "Burning Hands": {
    description: "Flames shoot from your fingers. 3d6 fire damage in cone.",
    level: "1st",
    school: "Evocation",
  },
  Sleep: { description: "Creatures in area fall unconscious. 5d8 HP affected.", level: "1st", school: "Enchantment" },
  "Detect Magic": { description: "Sense the presence of magic within 30 feet.", level: "1st", school: "Divination" },
  "Mage Armor": { description: "Touch a creature. AC becomes 13 + Dex modifier.", level: "1st", school: "Abjuration" },
  Thunderwave: {
    description: "Wave of thunderous force. 2d8 thunder damage, push.",
    level: "1st",
    school: "Evocation",
  },
  "Charm Person": { description: "Charm a humanoid you can see.", level: "1st", school: "Enchantment" },
  Identify: { description: "Learn the properties of a magic item.", level: "1st", school: "Divination" },
  "Feather Fall": { description: "Slow falling for up to five creatures.", level: "1st", school: "Transmutation" },
  "Cure Wounds": { description: "Touch a creature to restore 1d8+mod HP.", level: "1st", school: "Evocation" },
  "Healing Word": { description: "Bonus action heal. 1d4+mod HP at 60ft range.", level: "1st", school: "Evocation" },
  Bless: { description: "Up to 3 creatures add 1d4 to attacks and saves.", level: "1st", school: "Enchantment" },
  "Shield of Faith": { description: "Shimmering field grants +2 AC.", level: "1st", school: "Abjuration" },
  "Guiding Bolt": {
    description: "Flash of light. 4d6 radiant, next attack has advantage.",
    level: "1st",
    school: "Evocation",
  },
  "Inflict Wounds": { description: "Touch attack. 3d10 necrotic damage.", level: "1st", school: "Necromancy" },
  Sanctuary: { description: "Ward a creature. Attackers must make Wisdom save.", level: "1st", school: "Abjuration" },
  Command: { description: "Speak a one-word command. Target must obey.", level: "1st", school: "Enchantment" },
  Hex: { description: "Curse a creature. Extra 1d6 necrotic on hits.", level: "1st", school: "Enchantment" },
  "Armor of Agathys": {
    description: "Gain 5 temp HP. Attackers take 5 cold damage.",
    level: "1st",
    school: "Abjuration",
  },
  "Hellish Rebuke": { description: "Reaction: 2d10 fire damage when hit.", level: "1st", school: "Evocation" },
  "Witch Bolt": { description: "Sustain lightning. 1d12 initial, 1d12 each turn.", level: "1st", school: "Evocation" },
  "Hunter's Mark": { description: "Mark prey. Extra 1d6 damage on hits.", level: "1st", school: "Divination" },
  Entangle: { description: "Grasping plants restrain creatures in area.", level: "1st", school: "Conjuration" },
  "Faerie Fire": {
    description: "Outline creatures in light. Attacks have advantage.",
    level: "1st",
    school: "Evocation",
  },
  Goodberry: { description: "Create 10 berries that each heal 1 HP.", level: "1st", school: "Transmutation" },
  "Speak with Animals": { description: "Communicate with beasts.", level: "1st", school: "Divination" },
  "Fog Cloud": { description: "Create a sphere of fog that obscures vision.", level: "1st", school: "Conjuration" },
  "Chromatic Orb": {
    description: "Hurl an orb of energy. 3d8 damage of chosen type.",
    level: "1st",
    school: "Evocation",
  },
  "Dissonant Whispers": {
    description: "Whisper a discordant melody. 3d6 psychic, flee.",
    level: "1st",
    school: "Enchantment",
  },
  Heroism: { description: "Touch grants immunity to fear, temp HP each turn.", level: "1st", school: "Enchantment" },
  "Divine Favor": { description: "Weapon attacks deal extra 1d4 radiant.", level: "1st", school: "Evocation" },
  "Thunderous Smite": { description: "First hit deals 2d6 thunder, push 10ft.", level: "1st", school: "Evocation" },
  "Searing Smite": { description: "First hit deals 1d6 fire, ongoing 1d6.", level: "1st", school: "Evocation" },
  "Wrathful Smite": { description: "First hit deals 1d6 psychic, frightened.", level: "1st", school: "Evocation" },
  "Ensnaring Strike": { description: "First hit restrains with vines.", level: "1st", school: "Conjuration" },
  "Hail of Thorns": { description: "First ranged hit explodes with thorns.", level: "1st", school: "Conjuration" },
  Longstrider: { description: "Touch grants +10ft speed.", level: "1st", school: "Transmutation" },
  "Protection from Evil and Good": {
    description: "Ward against aberrations, celestials, etc.",
    level: "1st",
    school: "Abjuration",
  },
}

export function Spellbook({ spells, characterClass, onCastSpell, onClose }: SpellbookProps) {
  const cantrips = spells.filter((s) => SPELL_DETAILS[s]?.level === "Cantrip")
  const level1Spells = spells.filter((s) => SPELL_DETAILS[s]?.level === "1st")

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2 flex-row justify-between items-center">
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          Spellbook
        </CardTitle>
        <span className="text-xs text-muted-foreground">{characterClass}</span>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-2">
          <div className="space-y-4">
            {/* Cantrips */}
            {cantrips.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h3 className="font-semibold text-sm">Cantrips (At Will)</h3>
                </div>
                <div className="space-y-2">
                  {cantrips.map((spell) => {
                    const details = SPELL_DETAILS[spell]
                    return (
                      <div
                        key={spell}
                        className="p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => onCastSpell?.(spell)}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{spell}</span>
                          <Badge variant="outline" className="text-xs">
                            {details?.school}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{details?.description}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Level 1 Spells */}
            {level1Spells.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-blue-500" />
                  <h3 className="font-semibold text-sm">1st Level Spells</h3>
                </div>
                <div className="space-y-2">
                  {level1Spells.map((spell) => {
                    const details = SPELL_DETAILS[spell]
                    return (
                      <div
                        key={spell}
                        className="p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => onCastSpell?.(spell)}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{spell}</span>
                          <Badge variant="outline" className="text-xs">
                            {details?.school}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{details?.description}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {spells.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No spells known</p>
                <p className="text-xs">Your class does not use spells</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
