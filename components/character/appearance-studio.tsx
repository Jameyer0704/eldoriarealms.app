"use client"

import { useState, useCallback, useMemo, type ReactNode } from "react"
import { CartoonPaperDoll } from "@/components/character/cartoon-paper-doll"
import { colorsFromLegacyLook, resolveCreatorLayers } from "@/lib/game/cartoon-creator"
import { defaultAccessoryForArchetype } from "@/lib/character-creator/preview-manifest"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ATTIRE_LABELS,
  ATTIRES,
  BUILD_LABELS,
  COMPANION_ARCHETYPE_LABELS,
  COMPANION_ARCHETYPES,
  EYE_SHAPE_LABELS,
  EYE_SWATCHES,
  FEATURE_LABELS,
  FEATURES,
  HAIR_LENGTH_LABELS,
  HAIR_LENGTHS,
  HAIR_STYLE_LABELS,
  HAIR_STYLES,
  HAIR_SWATCHES,
  HEIGHT_LABELS,
  LINEAGE_LABELS,
  LINEAGES,
  PALETTE_SWATCHES,
  PRESENTATION_LABELS,
  SKIN_SWATCHES,
  VIBE_LABELS,
  VIBES,
  legacyStyleForAttire,
  presetAppearance,
  type AttireId,
  type BuildId,
  type CharacterAppearance,
  type CompanionArchetypeId,
  type DistinguishingFeatureId,
  type EyeShapeId,
  type HairLengthId,
  type HairStyleId,
  type HeightPresence,
  type LineageId,
  type PresentationId,
  type RomanceVibeId,
} from "@/lib/game/appearance"
import {
  defaultPronounsForGender,
  type CharacterGender,
  type CharacterMeta,
  type LoveInterestPreference,
} from "@/lib/game/character-meta"
import { ELDORIA_NPC_CAST } from "@/lib/world/npc-cast"
import { AppearanceCard } from "@/components/character/appearance-card"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"

export interface AppearanceStudioProps {
  meta: CharacterMeta
  onChange: (meta: CharacterMeta) => void
  intent: "create" | "edit"
  onSubmit: (meta: CharacterMeta) => void
  submitting?: boolean
  portraitSlot: ReactNode
  heroName: string
  onHeroNameChange: (name: string) => void
  onBack?: () => void
}

const TABS = [
  "Identity",
  "Face & Hair",
  "Features & Attire",
  "Love Interest",
  "Portrait",
] as const
type TabId = (typeof TABS)[number]

const PRONOUN_OPTIONS = ["she/her", "he/him", "they/them"] as const
const GENDER_OPTIONS: { id: CharacterGender; label: string }[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Nonbinary" },
]
const LOVE_INTEREST_OPTIONS: { id: LoveInterestPreference; label: string }[] = [
  { id: "anyone", label: "Anyone" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
]

const ROMANCEABLE_CAST = ELDORIA_NPC_CAST.filter((n) => n.romanceable)

function ensureAppearance(meta: CharacterMeta): CharacterAppearance {
  if (meta.appearance) return meta.appearance
  const id = meta.archetypeId ?? "enchantress"
  return presetAppearance(id)
}

function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      role={undefined}
      onClick={onClick}
      className={cn(
        "min-h-11 px-3 rounded-full shrink-0 text-sm border transition-colors",
        selected
          ? "border-primary bg-primary/15 text-primary"
          : "border-border text-muted-foreground hover:border-primary/40",
        className,
      )}
    >
      {children}
    </button>
  )
}

function SwatchButton({
  label,
  hex,
  selected,
  onClick,
}: {
  label: string
  hex: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex flex-col items-center gap-1 min-h-11 min-w-11 p-1 rounded-xl border transition-colors",
        selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/35",
      )}
    >
      <span
        className="size-7 rounded-full border border-black/10 shadow-inner"
        style={{ backgroundColor: hex }}
        aria-hidden
      />
      <span className="text-[10px] text-center leading-tight max-w-[4.5rem]">{label}</span>
    </button>
  )
}

export function AppearanceStudio({
  meta,
  onChange,
  intent,
  onSubmit,
  submitting,
  portraitSlot,
  heroName,
  onHeroNameChange,
  onBack,
}: AppearanceStudioProps) {
  const [tab, setTab] = useState<TabId>("Identity")
  const [pronounsTouched, setPronounsTouched] = useState(false)
  const [companionMode, setCompanionMode] = useState<"canon" | "custom" | "none">(() => {
    const c = meta.appearance?.companion
    if (!c) return "none"
    return c.source === "canon" ? "canon" : "custom"
  })

  const appearance = ensureAppearance(meta)
  const cartoonLayers = useMemo(
    () =>
      resolveCreatorLayers(appearance, {
        accessoryId:
          meta.accessoryId === undefined ? defaultAccessoryForArchetype(meta.archetypeId) : meta.accessoryId,
      }),
    [appearance, meta.accessoryId, meta.archetypeId],
  )
  const cartoonColors = useMemo(
    () => colorsFromLegacyLook(meta.skinTone, meta.hair, meta.eyes),
    [meta.eyes, meta.hair, meta.skinTone],
  )

  const patchAppearance = useCallback(
    (patch: Partial<CharacterAppearance>) => {
      const nextApp = { ...appearance, ...patch }
      if (patch.attire) {
        onChange({
          ...meta,
          style: legacyStyleForAttire(patch.attire),
          appearance: nextApp,
        })
        return
      }
      onChange({ ...meta, appearance: nextApp })
    },
    [appearance, meta, onChange],
  )

  const pickGender = (gender: CharacterGender) => {
    const next: CharacterMeta = { ...meta, gender }
    if (!pronounsTouched) {
      next.pronouns = defaultPronounsForGender(gender)
    }
    onChange(next)
  }

  const toggleFeature = (id: DistinguishingFeatureId) => {
    const feats = appearance.features.includes(id)
      ? appearance.features.filter((f) => f !== id)
      : appearance.features.length >= 3
        ? appearance.features
        : [...appearance.features, id]
    patchAppearance({ features: feats })
  }

  const primaryLabel = intent === "create" ? "Begin adventure" : "Save look"
  const canSubmit =
    intent === "edit"
      ? Boolean(meta.pronouns && meta.hair && meta.eyes && meta.style)
      : Boolean(heroName.trim() && meta.pronouns && meta.hair && meta.eyes && meta.style)

  return (
    <div className="flex flex-col h-[var(--app-height,100dvh)] max-h-[var(--app-height,100dvh)] overflow-hidden bg-background">
      <header className="shrink-0 px-4 pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-2 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 text-base"
          onClick={onBack}
          disabled={!onBack || submitting}
        >
          Back
        </Button>
        <h2 className="font-display text-base text-primary text-center flex-1">Customize your character</h2>
        <span className="w-14" aria-hidden />
      </header>

      <div
        role="tablist"
        aria-label="Character customization"
        className="shrink-0 flex gap-2 overflow-x-auto px-4 pb-2 scrollbar-none"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "min-h-11 px-3 rounded-full shrink-0 text-sm border",
              tab === t ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3" role="tabpanel">
        {tab === "Identity" && (
          <div className="space-y-4">
            {intent === "create" && (
              <div className="space-y-2">
                <Label htmlFor="studio-hero-name">Your name in the story</Label>
                <Input
                  id="studio-hero-name"
                  value={heroName}
                  onChange={(e) => onHeroNameChange(e.target.value)}
                  className="min-h-12 h-12 text-base"
                  autoComplete="name"
                />
              </div>
            )}
            <h3 className="sr-only">Gender and pronouns</h3>
            <div className="space-y-2">
              <Label>Gender</Label>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => (
                  <Chip key={g.id} selected={meta.gender === g.id} onClick={() => pickGender(g.id)}>
                    {g.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Pronouns</Label>
              <div className="flex flex-wrap gap-2">
                {PRONOUN_OPTIONS.map((p) => (
                  <Chip
                    key={p}
                    selected={meta.pronouns === p}
                    onClick={() => {
                      setPronounsTouched(true)
                      onChange({ ...meta, pronouns: p })
                    }}
                  >
                    {p}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Lineage</Label>
              <div className="flex flex-wrap gap-2">
                {LINEAGES.map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.lineage === id}
                    onClick={() => patchAppearance({ lineage: id })}
                  >
                    {LINEAGE_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Presentation</Label>
              <div className="flex flex-wrap gap-2">
                {(["feminine", "masculine", "androgynous"] as PresentationId[]).map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.presentation === id}
                    onClick={() => patchAppearance({ presentation: id })}
                  >
                    {PRESENTATION_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Build</Label>
              <div className="flex flex-wrap gap-2">
                {(["willowy", "soft", "athletic", "statuesque", "compact"] as BuildId[]).map((id) => (
                  <Chip key={id} selected={appearance.build === id} onClick={() => patchAppearance({ build: id })}>
                    {BUILD_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Height</Label>
              <div className="flex flex-wrap gap-2">
                {(["petite", "average", "tall", "commanding"] as HeightPresence[]).map((id) => (
                  <Chip key={id} selected={appearance.height === id} onClick={() => patchAppearance({ height: id })}>
                    {HEIGHT_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Vibe</Label>
              <div className="flex flex-wrap gap-2">
                {VIBES.map((id) => (
                  <Chip key={id} selected={appearance.vibe === id} onClick={() => patchAppearance({ vibe: id })}>
                    {VIBE_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Face & Hair" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Skin tone</Label>
              <div className="flex flex-wrap gap-2">
                {SKIN_SWATCHES.map((s) => (
                  <SwatchButton
                    key={s.id}
                    label={s.label}
                    hex={s.hex}
                    selected={meta.skinTone === s.id}
                    onClick={() => onChange({ ...meta, skinTone: s.id })}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Hair color</Label>
              <div className="flex flex-wrap gap-2">
                {HAIR_SWATCHES.map((s) => (
                  <SwatchButton
                    key={s.id}
                    label={s.label}
                    hex={s.hex}
                    selected={meta.hair === s.id}
                    onClick={() => onChange({ ...meta, hair: s.id })}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Hair length</Label>
              <div className="flex flex-wrap gap-2">
                {HAIR_LENGTHS.map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.hairLength === id}
                    onClick={() => patchAppearance({ hairLength: id })}
                  >
                    {HAIR_LENGTH_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Hair style</Label>
              <div className="flex flex-wrap gap-2">
                {HAIR_STYLES.map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.hairStyle === id}
                    onClick={() => patchAppearance({ hairStyle: id })}
                  >
                    {HAIR_STYLE_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Eye color</Label>
              <div className="flex flex-wrap gap-2">
                {EYE_SWATCHES.map((s) => (
                  <SwatchButton
                    key={s.id}
                    label={s.label}
                    hex={s.hex}
                    selected={meta.eyes === s.id}
                    onClick={() => onChange({ ...meta, eyes: s.id })}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Eye shape</Label>
              <div className="flex flex-wrap gap-2">
                {(["almond", "round", "upturned", "glowing"] as EyeShapeId[]).map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.eyeShape === id}
                    onClick={() => patchAppearance({ eyeShape: id })}
                  >
                    {EYE_SHAPE_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Features & Attire" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Features (up to 3)</Label>
              <div className="flex flex-wrap gap-2">
                {FEATURES.map((id) => (
                  <Chip
                    key={id}
                    selected={appearance.features.includes(id)}
                    onClick={() => toggleFeature(id)}
                  >
                    {FEATURE_LABELS[id]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Attire</Label>
              <div className="flex flex-col gap-2">
                {ATTIRES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patchAppearance({ attire: id })}
                    className={cn(
                      "min-h-11 w-full text-left px-3 rounded-xl border text-base transition-colors",
                      appearance.attire === id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/35",
                    )}
                  >
                    {ATTIRE_LABELS[id]}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Color palette</Label>
              <div className="flex flex-wrap gap-2">
                {PALETTE_SWATCHES.map((s) => (
                  <SwatchButton
                    key={s.id}
                    label={s.label}
                    hex={s.hex}
                    selected={meta.palette === s.id}
                    onClick={() => onChange({ ...meta, palette: s.id })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Love Interest" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Romance preference</Label>
              <div className="flex flex-wrap gap-2">
                {LOVE_INTEREST_OPTIONS.map((o) => (
                  <Chip
                    key={o.id}
                    selected={(meta.loveInterest ?? "anyone") === o.id}
                    onClick={() => onChange({ ...meta, loveInterest: o.id })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Companion focus (optional)</Label>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className={cn(
                    "min-h-11 rounded-xl border text-base px-3",
                    companionMode === "none" ? "border-primary bg-primary/10" : "border-border",
                  )}
                  onClick={() => {
                    setCompanionMode("none")
                    const { companion: _c, ...rest } = appearance
                    onChange({ ...meta, appearance: rest })
                  }}
                >
                  Let the story decide
                </button>
                <button
                  type="button"
                  className={cn(
                    "min-h-11 rounded-xl border text-base px-3",
                    companionMode === "canon" ? "border-primary bg-primary/10" : "border-border",
                  )}
                  onClick={() => setCompanionMode("canon")}
                >
                  Someone from the realm
                </button>
                <button
                  type="button"
                  className={cn(
                    "min-h-11 rounded-xl border text-base px-3",
                    companionMode === "custom" ? "border-primary bg-primary/10" : "border-border",
                  )}
                  onClick={() => {
                    setCompanionMode("custom")
                    patchAppearance({
                      companion: { source: "custom", name: "", archetype: "gentle-knight", vibe: "tender" },
                    })
                  }}
                >
                  Someone I describe
                </button>
              </div>
            </div>
            {companionMode === "canon" && (
              <div className="space-y-2">
                {ROMANCEABLE_CAST.map((npc) => (
                  <button
                    key={npc.id}
                    type="button"
                    className={cn(
                      "min-h-11 w-full text-left px-3 rounded-xl border text-base",
                      appearance.companion?.canonId === npc.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/35",
                    )}
                    onClick={() =>
                      patchAppearance({
                        companion: { source: "canon", canonId: npc.id, vibe: appearance.vibe },
                      })
                    }
                  >
                    {npc.name}
                    <span className="block text-xs text-muted-foreground">{npc.role}</span>
                  </button>
                ))}
              </div>
            )}
            {companionMode === "custom" && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="companion-name">Name</Label>
                  <Input
                    id="companion-name"
                    value={appearance.companion?.name ?? ""}
                    maxLength={40}
                    className="text-base min-h-12"
                    onChange={(e) =>
                      patchAppearance({
                        companion: {
                          source: "custom",
                          name: e.target.value,
                          archetype: appearance.companion?.archetype,
                          vibe: appearance.companion?.vibe,
                          look: appearance.companion?.look,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Archetype</Label>
                  <div className="flex flex-wrap gap-2">
                    {COMPANION_ARCHETYPES.map((id) => (
                      <Chip
                        key={id}
                        selected={appearance.companion?.archetype === id}
                        onClick={() =>
                          patchAppearance({
                            companion: {
                              source: "custom",
                              name: appearance.companion?.name,
                              archetype: id as CompanionArchetypeId,
                              vibe: appearance.companion?.vibe,
                              look: appearance.companion?.look,
                            },
                          })
                        }
                      >
                        {COMPANION_ARCHETYPE_LABELS[id]}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Their vibe</Label>
                  <div className="flex flex-wrap gap-2">
                    {VIBES.map((id) => (
                      <Chip
                        key={id}
                        selected={appearance.companion?.vibe === id}
                        onClick={() =>
                          patchAppearance({
                            companion: {
                              source: "custom",
                              name: appearance.companion?.name,
                              archetype: appearance.companion?.archetype,
                              vibe: id,
                              look: appearance.companion?.look,
                            },
                          })
                        }
                      >
                        {VIBE_LABELS[id]}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companion-look">Look (optional)</Label>
                  <Input
                    id="companion-look"
                    value={appearance.companion?.look ?? ""}
                    maxLength={80}
                    className="text-base min-h-12"
                    onChange={(e) =>
                      patchAppearance({
                        companion: {
                          source: "custom",
                          name: appearance.companion?.name,
                          archetype: appearance.companion?.archetype,
                          vibe: appearance.companion?.vibe,
                          look: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "Portrait" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-primary/20 bg-card/20 py-2">
              <CartoonPaperDoll layers={cartoonLayers} colors={cartoonColors} breathe={false} className="max-h-56" />
            </div>
            <div className="aspect-[3/4] max-h-72 mx-auto rounded-xl overflow-hidden border border-primary/20">
              <AppearanceCard meta={meta} name={heroName} className="w-full h-full" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              This sketch updates instantly. Paint once when the look feels right.
            </p>
            {portraitSlot}
          </div>
        )}
      </div>

      <footer className="shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        <Button
          type="button"
          className="w-full min-h-11 text-base font-display"
          disabled={submitting || !canSubmit}
          onClick={() => onSubmit({ ...meta, appearance })}
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" />
              {intent === "create" ? "Opening the first chapter…" : "Saving…"}
            </>
          ) : (
            primaryLabel
          )}
        </Button>
      </footer>
    </div>
  )
}