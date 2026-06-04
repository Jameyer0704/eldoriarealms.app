"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CHARACTER_CLASSES,
  CHARACTER_RACES,
  CHARACTER_BACKGROUNDS,
  CHARACTER_ALIGNMENTS,
  SPELLCASTER_SPELLS,
  type CharacterClass,
  type CharacterRace,
  type CharacterBackground,
  type CharacterAlignment,
} from "@/lib/types"
import { createCharacter } from "@/app/actions/character-actions"
import { performAbilityScoreRolls } from "@/app/actions/dice-actions"
import { Dice6, Sparkles, Wand2, ChevronRight, Check, Loader2 } from "lucide-react"

interface CharacterCreatorProps {
  sessionId: string
  onComplete: (characterName?: string) => void
}

const CLASS_INFO: Record<
  string,
  { description: string; hitDie: string; primaryStat: string; savingThrows: string; isSpellcaster: boolean }
> = {
  Fighter: {
    description: "A master of martial combat, skilled with a variety of weapons and armor.",
    hitDie: "d10",
    primaryStat: "Strength or Dexterity",
    savingThrows: "Strength, Constitution",
    isSpellcaster: false,
  },
  Wizard: {
    description: "A scholarly magic-user capable of manipulating the structures of reality.",
    hitDie: "d6",
    primaryStat: "Intelligence",
    savingThrows: "Intelligence, Wisdom",
    isSpellcaster: true,
  },
  Rogue: {
    description: "A scoundrel who uses stealth and trickery to overcome obstacles.",
    hitDie: "d8",
    primaryStat: "Dexterity",
    savingThrows: "Dexterity, Intelligence",
    isSpellcaster: false,
  },
  Cleric: {
    description: "A priestly champion who wields divine magic in service of a higher power.",
    hitDie: "d8",
    primaryStat: "Wisdom",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
  Ranger: {
    description: "A warrior who combats threats on the edges of civilization.",
    hitDie: "d10",
    primaryStat: "Dexterity and Wisdom",
    savingThrows: "Strength, Dexterity",
    isSpellcaster: true,
  },
  Paladin: {
    description: "A holy warrior bound to a sacred oath.",
    hitDie: "d10",
    primaryStat: "Strength and Charisma",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
  Barbarian: {
    description: "A fierce warrior who can enter a battle rage.",
    hitDie: "d12",
    primaryStat: "Strength",
    savingThrows: "Strength, Constitution",
    isSpellcaster: false,
  },
  Bard: {
    description: "An inspiring magician whose power echoes the music of creation.",
    hitDie: "d8",
    primaryStat: "Charisma",
    savingThrows: "Dexterity, Charisma",
    isSpellcaster: true,
  },
  Druid: {
    description: "A priest of the Old Faith, wielding the powers of nature.",
    hitDie: "d8",
    primaryStat: "Wisdom",
    savingThrows: "Intelligence, Wisdom",
    isSpellcaster: true,
  },
  Monk: {
    description: "A master of martial arts, harnessing the power of body and soul.",
    hitDie: "d8",
    primaryStat: "Dexterity and Wisdom",
    savingThrows: "Strength, Dexterity",
    isSpellcaster: false,
  },
  Sorcerer: {
    description: "A spellcaster who draws on inherent magic from a gift or bloodline.",
    hitDie: "d6",
    primaryStat: "Charisma",
    savingThrows: "Constitution, Charisma",
    isSpellcaster: true,
  },
  Warlock: {
    description: "A wielder of magic derived from a bargain with an extraplanar entity.",
    hitDie: "d8",
    primaryStat: "Charisma",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
}

const RACE_INFO: Record<string, { description: string; traits: string[]; speed: number }> = {
  Human: {
    description: "Versatile and ambitious, humans are the most adaptable of races.",
    traits: ["+1 to all ability scores", "Extra language"],
    speed: 30,
  },
  Elf: {
    description: "Elves are a magical people of otherworldly grace.",
    traits: ["+2 Dexterity", "Darkvision", "Fey Ancestry", "Trance"],
    speed: 30,
  },
  Dwarf: {
    description: "Bold and hardy, dwarves are known as skilled warriors and craftsmen.",
    traits: ["+2 Constitution", "Darkvision", "Dwarven Resilience", "Stonecunning"],
    speed: 25,
  },
  Halfling: {
    description: "Small but brave, halflings are nimble and lucky.",
    traits: ["+2 Dexterity", "Lucky", "Brave", "Halfling Nimbleness"],
    speed: 25,
  },
  Dragonborn: {
    description: "Born of dragons, they walk proudly through a world that greets them with fear.",
    traits: ["+2 Strength, +1 Charisma", "Breath Weapon", "Damage Resistance"],
    speed: 30,
  },
  Tiefling: {
    description: "Tieflings are derived from human bloodlines touched by the lower planes.",
    traits: ["+2 Charisma, +1 Intelligence", "Darkvision", "Hellish Resistance", "Infernal Legacy"],
    speed: 30,
  },
  "Half-Elf": {
    description: "Half-elves combine the best qualities of their elf and human parents.",
    traits: ["+2 Charisma, +1 to two others", "Darkvision", "Fey Ancestry", "Skill Versatility"],
    speed: 30,
  },
  "Half-Orc": {
    description: "Half-orcs combine the best qualities of humans and orcs.",
    traits: ["+2 Strength, +1 Constitution", "Darkvision", "Relentless Endurance", "Savage Attacks"],
    speed: 30,
  },
  Gnome: {
    description: "Gnomes are small, curious, and inventive.",
    traits: ["+2 Intelligence", "Darkvision", "Gnome Cunning"],
    speed: 25,
  },
  Goliath: {
    description: "Goliaths are massive humanoids who live in the highest mountains.",
    traits: ["+2 Strength, +1 Constitution", "Natural Athlete", "Stone's Endurance", "Powerful Build"],
    speed: 30,
  },
  Aasimar: {
    description: "Aasimar bear celestial blood in their veins.",
    traits: ["+2 Charisma", "Darkvision", "Celestial Resistance", "Healing Hands"],
    speed: 30,
  },
  Tabaxi: {
    description: "Tabaxi are feline humanoids with a love for exploration.",
    traits: ["+2 Dexterity, +1 Charisma", "Darkvision", "Feline Agility", "Cat's Claws"],
    speed: 30,
  },
}

const STARTING_EQUIPMENT: Record<string, string[]> = {
  Fighter: ["Longsword", "Shield", "Chain Mail", "Javelin x4", "Explorer's Pack"],
  Wizard: ["Quarterstaff", "Spellbook", "Arcane Focus", "Scholar's Pack", "Dagger"],
  Rogue: ["Rapier", "Shortbow", "Leather Armor", "Thieves' Tools", "Burglar's Pack"],
  Cleric: ["Mace", "Scale Mail", "Shield", "Holy Symbol", "Priest's Pack"],
  Ranger: ["Longbow", "Two Shortswords", "Leather Armor", "Explorer's Pack", "Arrows x20"],
  Paladin: ["Longsword", "Shield", "Chain Mail", "Holy Symbol", "Explorer's Pack"],
  Barbarian: ["Greataxe", "Two Handaxes", "Explorer's Pack", "Javelins x4"],
  Bard: ["Rapier", "Lute", "Leather Armor", "Diplomat's Pack", "Dagger"],
  Druid: ["Wooden Shield", "Scimitar", "Leather Armor", "Druidic Focus", "Explorer's Pack"],
  Monk: ["Shortsword", "Dart x10", "Dungeoneer's Pack"],
  Sorcerer: ["Light Crossbow", "Arcane Focus", "Dungeoneer's Pack", "Two Daggers"],
  Warlock: ["Light Crossbow", "Arcane Focus", "Scholar's Pack", "Leather Armor", "Dagger"],
}

export function CharacterCreator({ sessionId, onComplete }: CharacterCreatorProps) {
  const [step, setStep] = useState(1)
  const [characterName, setCharacterName] = useState("")
  const [selectedClass, setSelectedClass] = useState<CharacterClass | null>(null)
  const [selectedRace, setSelectedRace] = useState<CharacterRace | null>(null)
  const [selectedBackground, setSelectedBackground] = useState<CharacterBackground | null>(null)
  const [selectedAlignment, setSelectedAlignment] = useState<CharacterAlignment | null>(null)
  const [selectedSpells, setSelectedSpells] = useState<string[]>([])
  const [stats, setStats] = useState({
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  })
  const [pointsRemaining, setPointsRemaining] = useState(27)
  const [isCreating, setIsCreating] = useState(false)
  const [isRollingStats, setIsRollingStats] = useState(false)

  const isSpellcaster = selectedClass && CLASS_INFO[selectedClass]?.isSpellcaster
  const maxSpells = isSpellcaster ? 5 : 0

  const rollStats = async () => {
    setIsRollingStats(true)
    try {
      const { scores } = await performAbilityScoreRolls()
      setStats({
        strength: scores[0],
        dexterity: scores[1],
        constitution: scores[2],
        intelligence: scores[3],
        wisdom: scores[4],
        charisma: scores[5],
      })
      setPointsRemaining(0)
    } catch (error) {
      console.error("Failed to roll stats:", error)
    } finally {
      setIsRollingStats(false)
    }
  }

  const adjustStat = (stat: keyof typeof stats, change: number) => {
    const newValue = stats[stat] + change
    if (newValue < 8 || newValue > 15) return
    const cost = change > 0 ? 1 : -1
    if (pointsRemaining - cost < 0) return
    setStats({ ...stats, [stat]: newValue })
    setPointsRemaining(pointsRemaining - cost)
  }

  const toggleSpell = (spell: string) => {
    if (selectedSpells.includes(spell)) {
      setSelectedSpells(selectedSpells.filter((s) => s !== spell))
    } else if (selectedSpells.length < maxSpells) {
      setSelectedSpells([...selectedSpells, spell])
    }
  }

  const handleSubmit = async () => {
    if (!characterName.trim() || !selectedClass || !selectedRace || !selectedBackground || !selectedAlignment) return

    setIsCreating(true)
    try {
      await createCharacter({
        session_id: sessionId,
        character_name: characterName,
        character_class: selectedClass,
        character_race: selectedRace,
        background: selectedBackground,
        alignment: selectedAlignment,
        spells: selectedSpells,
        ...stats,
      })
      onComplete(characterName)
    } catch (error) {
      console.error("Failed to create character:", error)
      setIsCreating(false)
    }
  }

  const getModifier = (stat: number) => {
    const mod = Math.floor((stat - 10) / 2)
    return mod >= 0 ? `+${mod}` : `${mod}`
  }

  const canProceed = () => {
    switch (step) {
      case 1:
        return characterName.trim() !== ""
      case 2:
        return selectedRace !== null
      case 3:
        return selectedClass !== null
      case 4:
        return selectedBackground !== null && selectedAlignment !== null
      case 5:
        return true // Stats are always valid
      case 6:
        return !isSpellcaster || selectedSpells.length > 0
      default:
        return false
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-8">
      <div className="container px-4 mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex justify-center items-center gap-3 mb-4">
            <Sparkles className="w-10 h-10 text-amber-500" />
            <h1 className="text-4xl font-bold">Create Your Hero</h1>
          </div>
          <p className="text-muted-foreground">
            Step {step} of {isSpellcaster ? 6 : 5}
          </p>

          {/* Progress Steps */}
          <div className="flex justify-center gap-2 mt-4">
            {[1, 2, 3, 4, 5, ...(isSpellcaster ? [6] : [])].map((s) => (
              <div
                key={s}
                className={`w-3 h-3 rounded-full transition-colors ${
                  s === step ? "bg-primary" : s < step ? "bg-primary/50" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Name */}
        {step === 1 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>What is your name, adventurer?</CardTitle>
              <CardDescription>Choose a name that will echo through the ages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Enter your character's name..."
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                className="text-lg h-12"
                autoFocus
              />
            </CardContent>
          </Card>
        )}

        {/* Step 2: Race */}
        {step === 2 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Choose Your Race</CardTitle>
              <CardDescription>Your race determines your innate abilities and traits</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
                {CHARACTER_RACES.map((race) => (
                  <button
                    key={race}
                    onClick={() => setSelectedRace(race)}
                    className={`p-4 rounded-lg border text-left transition-all ${
                      selectedRace === race
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <div className="font-semibold mb-1">{race}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{RACE_INFO[race]?.description}</div>
                  </button>
                ))}
              </div>

              {selectedRace && RACE_INFO[selectedRace] && (
                <div className="mt-4 p-4 rounded-lg bg-muted/50 animate-in fade-in">
                  <h4 className="font-semibold mb-2">{selectedRace} Traits</h4>
                  <div className="flex flex-wrap gap-2">
                    {RACE_INFO[selectedRace].traits.map((trait) => (
                      <Badge key={trait} variant="secondary">
                        {trait}
                      </Badge>
                    ))}
                    <Badge variant="outline">Speed: {RACE_INFO[selectedRace].speed}ft</Badge>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Class */}
        {step === 3 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Choose Your Class</CardTitle>
              <CardDescription>Your class defines your combat style and abilities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
                {CHARACTER_CLASSES.map((charClass) => (
                  <button
                    key={charClass}
                    onClick={() => {
                      setSelectedClass(charClass)
                      setSelectedSpells([]) // Reset spells when class changes
                    }}
                    className={`p-4 rounded-lg border text-left transition-all ${
                      selectedClass === charClass
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{charClass}</span>
                      {CLASS_INFO[charClass]?.isSpellcaster && <Wand2 className="w-3 h-3 text-purple-500" />}
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-2">
                      {CLASS_INFO[charClass]?.description}
                    </div>
                  </button>
                ))}
              </div>

              {selectedClass && CLASS_INFO[selectedClass] && (
                <div className="mt-4 p-4 rounded-lg bg-muted/50 animate-in fade-in">
                  <h4 className="font-semibold mb-2">{selectedClass} Details</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Hit Die:</span> {CLASS_INFO[selectedClass].hitDie}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Primary:</span> {CLASS_INFO[selectedClass].primaryStat}
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Saving Throws:</span>{" "}
                      {CLASS_INFO[selectedClass].savingThrows}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-sm text-muted-foreground mb-2">Starting Equipment:</div>
                    <div className="flex flex-wrap gap-1">
                      {STARTING_EQUIPMENT[selectedClass]?.map((item) => (
                        <Badge key={item} variant="outline" className="text-xs">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 4: Background & Alignment */}
        {step === 4 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Background & Alignment</CardTitle>
              <CardDescription>Define your character&apos;s history and moral compass</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-base mb-3 block">Background</Label>
                <div className="grid gap-2 grid-cols-3 md:grid-cols-4">
                  {CHARACTER_BACKGROUNDS.map((bg) => (
                    <Button
                      key={bg}
                      variant={selectedBackground === bg ? "default" : "outline"}
                      onClick={() => setSelectedBackground(bg)}
                      className="h-auto py-2"
                      size="sm"
                    >
                      {bg}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-base mb-3 block">Alignment</Label>
                <div className="grid gap-2 grid-cols-3">
                  {CHARACTER_ALIGNMENTS.map((alignment) => (
                    <Button
                      key={alignment}
                      variant={selectedAlignment === alignment ? "default" : "outline"}
                      onClick={() => setSelectedAlignment(alignment)}
                      className="h-auto py-2"
                      size="sm"
                    >
                      {alignment}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Ability Scores */}
        {step === 5 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Ability Scores</CardTitle>
                  <CardDescription>Points remaining: {pointsRemaining}</CardDescription>
                </div>
                <Button variant="outline" onClick={rollStats} size="sm" disabled={isRollingStats}>
                  {isRollingStats ? (
                    <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                  ) : (
                    <Dice6 className="mr-2 w-4 h-4" />
                  )}
                  {isRollingStats ? "Rolling..." : "Roll Stats"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3">
                {Object.entries(stats).map(([stat, value]) => (
                  <div key={stat} className="p-4 rounded-lg border bg-card">
                    <Label className="font-semibold capitalize text-center block mb-2">{stat}</Label>
                    <div className="flex justify-center items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 bg-transparent"
                        onClick={() => adjustStat(stat as keyof typeof stats, -1)}
                        disabled={value <= 8}
                      >
                        -
                      </Button>
                      <div className="text-center w-12">
                        <div className="text-2xl font-bold">{value}</div>
                        <div className="text-xs text-muted-foreground">{getModifier(value)}</div>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 bg-transparent"
                        onClick={() => adjustStat(stat as keyof typeof stats, 1)}
                        disabled={value >= 15 || pointsRemaining <= 0}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 6: Spells (for spellcasters) */}
        {step === 6 && isSpellcaster && selectedClass && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Choose Your Spells</CardTitle>
              <CardDescription>
                Select up to {maxSpells} spells ({selectedSpells.length}/{maxSpells} chosen)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="cantrips">
                <TabsList className="mb-4">
                  <TabsTrigger value="cantrips">Cantrips</TabsTrigger>
                  <TabsTrigger value="level1">1st Level</TabsTrigger>
                </TabsList>

                <TabsContent value="cantrips">
                  <ScrollArea className="h-64">
                    <div className="grid gap-2 grid-cols-2">
                      {SPELLCASTER_SPELLS[selectedClass]?.cantrips.map((spell) => (
                        <button
                          key={spell}
                          onClick={() => toggleSpell(spell)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            selectedSpells.includes(spell)
                              ? "border-primary bg-primary/10 ring-2 ring-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {selectedSpells.includes(spell) && <Check className="w-4 h-4 text-primary" />}
                            <span className="font-medium text-sm">{spell}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="level1">
                  <ScrollArea className="h-64">
                    <div className="grid gap-2 grid-cols-2">
                      {SPELLCASTER_SPELLS[selectedClass]?.level1.map((spell) => (
                        <button
                          key={spell}
                          onClick={() => toggleSpell(spell)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            selectedSpells.includes(spell)
                              ? "border-primary bg-primary/10 ring-2 ring-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {selectedSpells.includes(spell) && <Check className="w-4 h-4 text-primary" />}
                            <span className="font-medium text-sm">{spell}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button variant="outline" onClick={() => setStep(step - 1)} disabled={step === 1}>
            Back
          </Button>

          {step < (isSpellcaster ? 6 : 5) ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canProceed()}>
              Continue
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isCreating || !canProceed()} className="min-w-32">
              {isCreating ? "Creating..." : "Begin Adventure"}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
