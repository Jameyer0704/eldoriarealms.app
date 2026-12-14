"use client"

import { useCallback, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { PrimaryAction } from "@/components/ui/primary-action"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { CharacterPortraitPreview, type PortraitLook } from "@/components/character-portrait-preview"
import {
  defaultPronounsForGender,
  type CharacterGender,
  type CharacterMeta,
  type LoveInterestPreference,
} from "@/lib/game/character-meta"
import {
  ATTIRE_LABELS,
  ATTIRES,
  BUILD_LABELS,
  BUILDS,
  EYE_SHAPE_LABELS,
  EYE_SHAPES,
  EYE_SWATCHES,
  FEATURE_LABELS,
  FEATURES,
  HAIR_LENGTH_LABELS,
  HAIR_LENGTHS,
  HAIR_STYLE_LABELS,
  HAIR_STYLES,
  HAIR_SWATCHES,
  HEIGHT_LABELS,
  HEIGHTS,
  LINEAGE_LABELS,
  LINEAGES,
  PALETTE_SWATCHES,
  PRESENTATION_LABELS,
  PRESENTATIONS,
  SKIN_SWATCHES,
  VIBE_LABELS,
  VIBES,
  legacyStyleForAttire,
  presetAppearance,
  presetLegacyLook,
  randomAppearance,
  type CharacterAppearance,
  type DistinguishingFeatureId,
  type LineageId,
} from "@/lib/game/appearance"
import {
  BACKSTORIES,
  DESIRES,
  DYNAMICS,
  FEARS,
  KITS,
  TRAITS,
  VOICES,
  heroNameDecision,
  paceNoteForId,
  randomHeroSelection,
  selectionForPreset,
  type HeroSelection,
  type PaceId,
} from "@/lib/content/hero"
import { formatPromptHeroCard } from "@/lib/game/prompt-hero-card"
import { ARCHETYPE_DEFAULT_BACKGROUND } from "@/lib/game/story-picks"
import { cn } from "@/lib/utils"

const STEP_TITLES = [
  "A way to begin",
  "Your name",
  "How you look",
  "What you carry inside",
  "Heart and kit",
  "Your hero",
] as const

const PRONOUN_OPTIONS = ["she/her", "he/him", "they/them"] as const
const GENDER_OPTIONS: { id: CharacterGender; label: string }[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Nonbinary" },
]
const LOVE_OPTIONS: { id: LoveInterestPreference; label: string }[] = [
  { id: "anyone", label: "Anyone" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
]
const PACE_OPTIONS: { id: PaceId; label: string }[] = [
  { id: "slow-burn", label: paceNoteForId("slow-burn") },
  { id: "dialogue", label: paceNoteForId("dialogue") },
  { id: "cozy", label: paceNoteForId("cozy") },
]

function legalFeaturesForLineage(lineage: LineageId): DistinguishingFeatureId[] {
  return FEATURES.filter((feature) => {
    if (feature === "fae-wings") return lineage === "fae"
    if (feature === "horns") return lineage === "tiefling"
    if (feature === "pointed-ears") return lineage === "high-elf" || lineage === "fae" || lineage === "half-vampire"
    return true
  })
}

function sanitizeFeatures(lineage: LineageId, features: DistinguishingFeatureId[]): DistinguishingFeatureId[] {
  const allowed = new Set(legalFeaturesForLineage(lineage))
  return features.filter((f) => allowed.has(f)).slice(0, 2)
}

function pickOne<T extends { id: string }>(rows: readonly T[]): T {
  return rows[Math.floor(Math.random() * rows.length)]!
}

function pickTwoTraits(): [typeof TRAITS[number]["id"], typeof TRAITS[number]["id"]] {
  const a = pickOne(TRAITS)
  let b = pickOne(TRAITS)
  while (b.id === a.id) b = pickOne(TRAITS)
  return [a.id, b.id]
}

export function HeroSteps<T extends { id: string; title: string; tagline: string }>({
  archetypes,
  submitting,
  onAdvanced,
  onBegin,
  initialStep = 1,
  initialName = "",
  startRandomized = false,
}: {
  archetypes: readonly T[]
  submitting: boolean
  onAdvanced: () => void
  onBegin: (archetype: T, name: string, meta: CharacterMeta) => void
  portraitSlot?: React.ReactNode
  initialStep?: number
  initialName?: string
  startRandomized?: boolean
}) {
  const seeded = startRandomized ? randomHeroSelection(() => 0.42) : null
  const firstId = seeded?.presetId ?? archetypes[0]?.id ?? "enchantress"
  const opening = seeded?.selection ?? selectionForPreset(firstId)
  const openingLook = seeded ? randomAppearance(() => 0.42) : presetAppearance(firstId)
  const openingLegacy = presetLegacyLook(firstId)
  const [step, setStep] = useState(() => Math.min(6, Math.max(1, initialStep)))
  const [archetypeId, setArchetypeId] = useState(firstId)
  const [selection, setSelection] = useState<HeroSelection>(opening)
  const [traits, setTraits] = useState<(typeof TRAITS)[number]["id"][]>(() => [...opening.traitIds])
  const [appearance, setAppearance] = useState<CharacterAppearance>(openingLook)
  const [gender, setGender] = useState<CharacterGender>("woman")
  const [pronouns, setPronouns] = useState("she/her")
  const [pronounsTouched, setPronounsTouched] = useState(false)
  const [name, setName] = useState(initialName)
  const [legacy] = useState(openingLegacy)
  const [hair, setHair] = useState(legacy.hair)
  const [eyes, setEyes] = useState(legacy.eyes)
  const [skinTone, setSkinTone] = useState(legacy.skinTone)
  const [palette, setPalette] = useState(legacy.palette)
  const [love, setLove] = useState<LoveInterestPreference>("anyone")
  const [nameError, setNameError] = useState<string | null>(null)
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>()

  const archetype = useMemo(
    () => archetypes.find((a) => a.id === archetypeId) ?? archetypes[0]!,
    [archetypes, archetypeId],
  )

  const applyPreset = useCallback((id: string) => {
    const next = selectionForPreset(id)
    setArchetypeId(id)
    setSelection(next)
    setTraits([...next.traitIds])
    const look = presetAppearance(id)
    setAppearance(look)
    const leg = presetLegacyLook(id)
    setHair(leg.hair)
    setEyes(leg.eyes)
    setSkinTone(leg.skinTone)
    setPalette(leg.palette)
  }, [])

  const draftMeta = useCallback((): CharacterMeta => {
    return {
      gender,
      pronouns,
      hair,
      eyes,
      skinTone,
      palette,
      style: legacyStyleForAttire(appearance.attire),
      archetypeTitle: archetype.title,
      archetypeId: archetype.id,
      loveInterest: love,
      storyBackground: ARCHETYPE_DEFAULT_BACKGROUND[archetypeId] ?? "everyfolk",
      storyHeart: "balanced",
      appearance,
      hero: selection,
      ...(portraitUrl ? { portraitUrl } : {}),
    }
  }, [appearance, archetype, archetypeId, eyes, gender, hair, love, palette, portraitUrl, pronouns, selection, skinTone])

  const portraitLook: PortraitLook = useMemo(
    () => ({
      name: name.trim() || archetype.title,
      gender,
      hair,
      eyes,
      skinTone,
      palette,
      style: legacyStyleForAttire(appearance.attire),
      eyeShape: appearance.eyeShape,
      lineage: appearance.lineage,
      features: appearance.features,
      attire: appearance.attire,
    }),
    [appearance, archetype.title, eyes, gender, hair, name, palette, skinTone],
  )

  const randomizeAll = () => {
    const result = randomHeroSelection()
    applyPreset(result.presetId)
    setSelection(result.selection)
    setTraits([...result.selection.traitIds])
    setAppearance(randomAppearance())
  }

  const toggleTrait = (id: (typeof TRAITS)[number]["id"]) => {
    setTraits((current) => {
      let next: (typeof TRAITS)[number]["id"][]
      if (current.includes(id)) next = current.filter((trait) => trait !== id)
      else if (current.length >= 2) next = [current[1]!, id]
      else next = [...current, id]
      if (next.length === 2 && next[0] !== next[1]) {
        setSelection((prev) => ({ ...prev, traitIds: [next[0]!, next[1]!] }))
      }
      return next
    })
  }

  const begin = () => {
    const decision = heroNameDecision(name)
    if (decision.blocked || !decision.name) {
      setNameError("That name can't be used.")
      return
    }
    setNameError(null)
    onBegin(archetype, decision.name, draftMeta())
  }

  const cardPreview = formatPromptHeroCard(name.trim() || "Hero", draftMeta())

  const nameBlocked = heroNameDecision(name).blocked || !name.trim()

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="text-base text-muted-foreground">Step {step} of 6</p>
        <h1 className="font-display text-xl font-semibold text-primary mt-1 mb-4">{STEP_TITLES[step - 1]}</h1>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-4 pb-4">
          {step === 1 && (
            <>
              <div className="space-y-2">
                {archetypes.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    aria-pressed={archetypeId === row.id}
                    disabled={submitting}
                    onClick={() => applyPreset(row.id)}
                    className={cn(
                      "min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base flex gap-3 items-center",
                      archetypeId === row.id ? "border-primary bg-primary/10" : "border-border",
                    )}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-primary/25">
                      <CachedArtImage
                        assetKey={`archetype.${row.id}`}
                        alt={row.title}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <span>
                      <span className="font-display block text-primary">{row.title}</span>
                      <span className="text-muted-foreground text-base">{row.tagline}</span>
                    </span>
                  </button>
                ))}
              </div>
              <button type="button" className="min-h-11 text-base text-muted-foreground" onClick={randomizeAll}>
                Randomize
              </button>
              <details>
                <summary className="min-h-11 cursor-pointer text-base text-muted-foreground list-none">
                  Advanced builder
                </summary>
                <button type="button" className="min-h-11 text-base text-primary mt-2" onClick={onAdvanced}>
                  Open advanced builder
                </button>
              </details>
            </>
          )}

          {step === 2 && (
            <>
              <Input
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameError(null)
                }}
                autoComplete="nickname"
                enterKeyHint="next"
                placeholder="Your name"
                className="text-base min-h-11"
              />
              {nameError ? <p className="text-destructive text-base">{nameError}</p> : null}
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={gender === opt.id}
                    className={cn(
                      "min-h-11 rounded-full border px-3 text-base",
                      gender === opt.id ? "border-primary bg-primary/10" : "border-border",
                    )}
                    onClick={() => {
                      setGender(opt.id)
                      if (!pronounsTouched) setPronouns(defaultPronounsForGender(opt.id))
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {PRONOUN_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={pronouns === p}
                    className={cn(
                      "min-h-11 rounded-full border px-3 text-base",
                      pronouns === p ? "border-primary bg-primary/10" : "border-border",
                    )}
                    onClick={() => {
                      setPronouns(p)
                      setPronounsTouched(true)
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <p className="text-base text-muted-foreground mb-2">Lineage</p>
                <div className="flex flex-wrap gap-2">
                  {LINEAGES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.lineage === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.lineage === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() =>
                        setAppearance((a) => ({
                          ...a,
                          lineage: id,
                          features: sanitizeFeatures(id, a.features),
                        }))
                      }
                    >
                      {LINEAGE_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Presentation</p>
                <div className="flex flex-wrap gap-2">
                  {PRESENTATIONS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.presentation === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.presentation === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, presentation: id }))}
                    >
                      {PRESENTATION_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Build</p>
                <div className="flex flex-wrap gap-2">
                  {BUILDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.build === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.build === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, build: id }))}
                    >
                      {BUILD_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Height</p>
                <div className="flex flex-wrap gap-2">
                  {HEIGHTS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.height === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.height === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, height: id }))}
                    >
                      {HEIGHT_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Hair color</p>
                <div className="flex flex-wrap gap-2">
                  {HAIR_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      aria-pressed={hair === sw.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        hair === sw.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setHair(sw.id)}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Eyes</p>
                <div className="flex flex-wrap gap-2">
                  {EYE_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      aria-pressed={eyes === sw.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        eyes === sw.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setEyes(sw.id)}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Hair length & style</p>
                <div className="flex flex-wrap gap-2">
                  {HAIR_LENGTHS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.hairLength === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.hairLength === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, hairLength: id }))}
                    >
                      {HAIR_LENGTH_LABELS[id]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {HAIR_STYLES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.hairStyle === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.hairStyle === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, hairStyle: id }))}
                    >
                      {HAIR_STYLE_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Eye shape</p>
                <div className="flex flex-wrap gap-2">
                  {EYE_SHAPES.map((eyeShapeId) => (
                    <button
                      key={eyeShapeId}
                      type="button"
                      aria-pressed={appearance.eyeShape === eyeShapeId}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.eyeShape === eyeShapeId ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, eyeShape: eyeShapeId }))}
                    >
                      {EYE_SHAPE_LABELS[eyeShapeId]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Skin & palette</p>
                <div className="flex flex-wrap gap-2">
                  {SKIN_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      aria-pressed={skinTone === sw.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        skinTone === sw.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setSkinTone(sw.id)}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {PALETTE_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      aria-pressed={palette === sw.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        palette === sw.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setPalette(sw.id)}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Features (up to two)</p>
                <div className="flex flex-wrap gap-2">
                  {legalFeaturesForLineage(appearance.lineage).map((id) => {
                    const on = appearance.features.includes(id)
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        className={cn(
                          "min-h-11 rounded-full border px-3 text-base",
                          on ? "border-primary bg-primary/10" : "border-border",
                        )}
                        onClick={() => {
                          setAppearance((a) => {
                            let next = [...a.features]
                            if (next.includes(id)) next = next.filter((f) => f !== id)
                            else if (next.length >= 2) next = [next[1]!, id]
                            else next.push(id)
                            return { ...a, features: next }
                          })
                        }}
                      >
                        {FEATURE_LABELS[id]}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div>
                <p className="text-base text-muted-foreground mb-2">Attire & vibe</p>
                <div className="flex flex-wrap gap-2">
                  {ATTIRES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.attire === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.attire === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, attire: id }))}
                    >
                      {ATTIRE_LABELS[id]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {VIBES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={appearance.vibe === id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        appearance.vibe === id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setAppearance((a) => ({ ...a, vibe: id }))}
                    >
                      {VIBE_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="min-h-11 text-base text-muted-foreground"
                onClick={() => setAppearance(randomAppearance())}
              >
                Shuffle look
              </button>
            </>
          )}

          {step === 4 && (
            <>
              <CatalogPick title="Voice" rows={VOICES} selected={selection.voiceId} onPick={(id) => setSelection((s) => ({ ...s, voiceId: id }))} />
              <div>
                <p className="text-base text-muted-foreground mb-2">Traits (pick two)</p>
                {TRAITS.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    aria-pressed={traits.includes(row.id)}
                    className={cn(
                      "min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base mb-2",
                      traits.includes(row.id) ? "border-primary bg-primary/10" : "border-border",
                    )}
                    onClick={() => toggleTrait(row.id)}
                  >
                    {row.line}
                  </button>
                ))}
              </div>
              <CatalogPick title="Fear" rows={FEARS} selected={selection.fearId} onPick={(id) => setSelection((s) => ({ ...s, fearId: id }))} />
              <CatalogPick title="Desire" rows={DESIRES} selected={selection.desireId} onPick={(id) => setSelection((s) => ({ ...s, desireId: id }))} />
              <CatalogPick title="Backstory" rows={BACKSTORIES} selected={selection.backstoryId} onPick={(id) => setSelection((s) => ({ ...s, backstoryId: id }))} />
              <button
                type="button"
                className="min-h-11 text-base text-muted-foreground"
                onClick={() => {
                  const nextTraits = pickTwoTraits()
                  setTraits([...nextTraits])
                  setSelection((s) => ({
                    ...s,
                    voiceId: pickOne(VOICES).id,
                    traitIds: nextTraits,
                    fearId: pickOne(FEARS).id,
                    desireId: pickOne(DESIRES).id,
                    backstoryId: pickOne(BACKSTORIES).id,
                  }))
                }}
              >
                Shuffle this step
              </button>
            </>
          )}

          {step === 5 && (
            <>
              <CatalogPick title="Kit" rows={KITS} selected={selection.kitId} onPick={(id) => setSelection((s) => ({ ...s, kitId: id }))} />
              <div>
                <p className="text-base text-muted-foreground mb-2">Drawn to</p>
                <div className="flex flex-wrap gap-2">
                  {LOVE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={love === opt.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        love === opt.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setLove(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <CatalogPick title="Dynamic" rows={DYNAMICS} selected={selection.dynamicId} onPick={(id) => setSelection((s) => ({ ...s, dynamicId: id }))} />
              <div>
                <p className="text-base text-muted-foreground mb-2">Pace</p>
                <div className="flex flex-wrap gap-2">
                  {PACE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selection.paceId === opt.id}
                      className={cn(
                        "min-h-11 rounded-full border px-3 text-base",
                        selection.paceId === opt.id ? "border-primary bg-primary/10" : "border-border",
                      )}
                      onClick={() => setSelection((s) => ({ ...s, paceId: opt.id }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="min-h-11 text-base text-muted-foreground"
                onClick={() => {
                  const loves = ["anyone", "women", "men"] as const
                  setLove(loves[Math.floor(Math.random() * loves.length)]!)
                  setSelection((s) => ({
                    ...s,
                    kitId: pickOne(KITS).id,
                    dynamicId: pickOne(DYNAMICS).id,
                    paceId: pickOne(PACE_OPTIONS).id,
                  }))
                }}
              >
                Shuffle this step
              </button>
            </>
          )}

          {step === 6 && (
            <>
              <p className="font-display text-lg break-words text-foreground">{cardPreview}</p>
              {nameError ? <p className="text-destructive text-base">{nameError}</p> : null}
              <CharacterPortraitPreview look={portraitLook} onPortraitUrl={setPortraitUrl} />
            </>
          )}
        </div>

        <div className="shrink-0 flex gap-3 items-center pt-2 border-t border-border/60">
          {step > 1 ? (
            <button
              type="button"
              className="min-h-11 text-base text-muted-foreground px-2"
              onClick={() => setStep(step - 1)}
            >
              Back
            </button>
          ) : (
            <span className="min-h-11 w-12" />
          )}
          <PrimaryAction
            disabled={
              submitting ||
              (step === 2 && nameBlocked) ||
              (step === 4 && traits.length !== 2) ||
              (step === 6 && submitting)
            }
            onClick={() => {
              if (step < 6) setStep(step + 1)
              else begin()
            }}
          >
            {step === 6 ? "Begin" : "Next"}
          </PrimaryAction>
        </div>
      </div>
    </div>
  )
}

function CatalogPick<T extends string>({
  title,
  rows,
  selected,
  onPick,
}: {
  title: string
  rows: readonly { id: T; line: string }[]
  selected: T
  onPick: (id: T) => void
}) {
  return (
    <div>
      <p className="text-base text-muted-foreground mb-2">{title}</p>
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          aria-pressed={selected === row.id}
          className={cn(
            "min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base mb-2",
            selected === row.id ? "border-primary bg-primary/10" : "border-border",
          )}
          onClick={() => onPick(row.id)}
        >
          {row.line}
        </button>
      ))}
    </div>
  )
}