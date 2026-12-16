"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { BookOpen, X, Sparkles, Zap, Clock, Crosshair, Timer, FlaskConical } from "lucide-react"
import { lookupSpell } from "@/lib/game/content"
import type { CanonicalSpell } from "@/lib/game/content"

const marks: Record<string, [string, string]> = {
  abjuration: ["#99dffd", "M12 4 19 7V12Q19 17 12 21Q5 17 5 12V7ZM9 12l2 2 4-5"],
  conjuration: ["#ffc27d", "M5 17 12 4 19 17ZM5 9 12 21 19 9Z"],
  divination: ["#eacfff", "M3 12Q12 1 21 12Q12 23 3 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
  enchantment: ["#ffaec5", "M12 20 5 13C0 5 10 3 12 9C14 3 24 5 19 13Z"],
  evocation: ["#ffaf86", "M14 3 5 14H11L9 21 19 10H13Z"],
  illusion: ["#c8acff", "M14 4A8 8 0 1 0 20 15Q9 17 14 4ZM18 5V10M15.5 7.5H20.5"],
  necromancy: ["#a6e1b6", "M12 20V9M12 16Q3 14 5 7Q12 7 12 16ZM12 12Q13 4 19 5Q20 11 12 12Z"],
  transmutation: ["#f7d98f", "M4 12Q5 3 17 6L14 3M17 6 14 9M20 12Q19 21 7 18L10 21M7 18 10 15"],
}

function SchoolSeal({ school }: { school: string }) {
  const mark = marks[school.toLowerCase()]
  if (!Array.isArray(mark)) return null
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" className="shrink-0">
      <circle cx="12" cy="12" r="11.5" fill="#102338" stroke={mark[0]} />
      <path d={mark[1]} stroke={mark[0]} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </svg>
  )
}

interface SpellbookProps {
  spells: string[]
  characterClass: string
  onCastSpell?: (spell: string) => void
  onClose?: () => void
}

/** Ordinal label for a spell level number */
function spellLevelLabel(level: number): string {
  if (level === 0) return "Cantrip"
  const suffixes = ["th", "st", "nd", "rd"]
  const suffix = level <= 3 ? suffixes[level] : "th"
  return `${level}${suffix} Level`
}

/** Group spells into levels 0-9 */
function groupByLevel(spells: string[]): Map<number, Array<{ name: string; canonical: CanonicalSpell | undefined }>> {
  const groups = new Map<number, Array<{ name: string; canonical: CanonicalSpell | undefined }>>()
  for (const name of spells) {
    const canonical = lookupSpell(name)
    const level = canonical?.level ?? 1 // unknown spells go into level-1 bucket
    if (!groups.has(level)) groups.set(level, [])
    groups.get(level)!.push({ name, canonical })
  }
  return new Map([...groups.entries()].sort((a, b) => a[0] - b[0]))
}

/** Format components into a compact string like "V, S, M (bat fur)" */
function formatComponents(spell: CanonicalSpell): string {
  const parts: string[] = []
  if (spell.components.verbal) parts.push("V")
  if (spell.components.somatic) parts.push("S")
  if (spell.components.material) parts.push(`M (${spell.components.material})`)
  return parts.join(", ")
}

function SpellCard({
  name,
  canonical,
  onCastSpell,
}: {
  name: string
  canonical: CanonicalSpell | undefined
  onCastSpell?: (spell: string) => void
}) {
  if (!canonical) {
    // Graceful fallback for spells not found in catalog
    return (
      <div className="p-3 rounded-lg border bg-card">
        <div className="flex items-center justify-between mb-1">
          <span className="font-medium text-sm">{name}</span>
          <Badge variant="secondary" className="text-[10px]">Unknown</Badge>
        </div>
        <p className="text-xs text-muted-foreground italic mb-2">
          No details found in spell catalog.
        </p>
        {onCastSpell && (
          <Button
            size="sm"
            variant="outline"
            className="w-full min-h-11 text-sm"
            onClick={() => onCastSpell(name)}
          >
            Cast {name}
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="p-3 rounded-lg border bg-card space-y-2">
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-2">
        <SchoolSeal school={canonical.school} />
        <span className="flex-1 min-w-24 break-words font-medium text-base leading-tight">{canonical.name}</span>
        <div className="flex items-center gap-1 shrink-0">
          {canonical.concentration && (
            <Badge variant="outline" className="text-[9px] border-chart-3/50 text-chart-3 px-1 py-0">
              Conc
            </Badge>
          )}
          <Badge variant="outline" className="text-[10px]">
            {canonical.school}
          </Badge>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground leading-relaxed">{canonical.description}</p>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Clock className="size-2.5 shrink-0" />
          <span>{canonical.castTime}</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Crosshair className="size-2.5 shrink-0" />
          <span>{canonical.range}</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Timer className="size-2.5 shrink-0" />
          <span>{canonical.duration}</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <FlaskConical className="size-2.5 shrink-0" />
          <span>{formatComponents(canonical)}</span>
        </div>
      </div>

      {/* Damage / healing */}
      {(canonical.damage || canonical.healingDie) && (
        <div className="flex gap-1.5 flex-wrap">
          {canonical.damage && (
            <Badge variant="outline" className="text-[10px] border-destructive/40 text-destructive">
              {canonical.damage}
              {canonical.attackRoll === "ranged" ? " ranged" : canonical.attackRoll === "melee" ? " melee" : ""}
            </Badge>
          )}
          {canonical.healingDie && (
            <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">
              Heals {canonical.healingDie}
            </Badge>
          )}
          {canonical.savingThrow && (
            <Badge variant="outline" className="text-[10px] border-chart-5/40 text-chart-5">
              {canonical.savingThrow} save
            </Badge>
          )}
        </div>
      )}

      {/* Upcast effect */}
      {canonical.upcastEffect && (
        <p className="text-[10px] text-chart-3 leading-relaxed">
          <span className="font-semibold">At Higher Levels:</span> {canonical.upcastEffect}
        </p>
      )}

      {/* Cast button */}
      {onCastSpell && (
        <Button
          size="sm"
          variant="outline"
          className="w-full min-h-11 text-sm mt-1"
          onClick={() => onCastSpell(name)}
        >
          Cast {canonical.name}
        </Button>
      )}
    </div>
  )
}

export function Spellbook({ spells, characterClass, onCastSpell, onClose }: SpellbookProps) {
  const grouped = groupByLevel(spells)

  const levelIcons: Record<number, typeof Sparkles> = {
    0: Sparkles,
  }
  const defaultLevelIcon = Zap

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2 flex-row justify-between items-center shrink-0">
        <CardTitle className="flex items-center gap-2 text-base">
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
      <CardContent className="flex-1 overflow-hidden p-2">
        <ScrollArea className="h-full pr-1">
          <div className="space-y-5 p-1">
            {spells.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No spells known</p>
                <p className="text-xs">Your class does not use spells</p>
              </div>
            )}

            {[...grouped.entries()].map(([level, entries]) => {
              const Icon = levelIcons[level] ?? defaultLevelIcon
              return (
                <div key={level}>
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={`w-4 h-4 ${level === 0 ? "text-amber-500" : "text-blue-500"}`} />
                    <h3 className="font-semibold text-sm">
                      {level === 0 ? "Cantrips (At Will)" : `${spellLevelLabel(level)} Spells`}
                    </h3>
                    <Badge variant="secondary" className="text-[10px] ml-auto">
                      {entries.length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {entries.map(({ name, canonical }) => (
                      <SpellCard
                        key={name}
                        name={name}
                        canonical={canonical}
                        onCastSpell={onCastSpell}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
