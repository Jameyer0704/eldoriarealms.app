"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { PrimaryAction } from "@/components/ui/primary-action"
import { Button } from "@/components/ui/button"
import { arrivals, firstPort } from "@/lib/game/arrival"
import { tideStart, tideView } from "@/lib/game/tideglass"
import { PaintedArchetype } from "./painted-archetype"
import { HarborSprite, SpritePicker } from "./harbor-sprite"
import { walkingLook, editWalkingLook } from "@/lib/game/harbor-look"
import { Shuffle, SlidersHorizontal } from "lucide-react"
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
  kitById,
  traitById,
  dynamicById,
  voiceById,
  backstoryById,
  fearById,
  desireById,
  paceNoteForId,
  randomHeroSelection,
  selectionForPreset,
  type HeroSelection,
  type PaceId,
} from "@/lib/content/hero"
import { ARCHETYPE_DEFAULT_BACKGROUND } from "@/lib/game/story-picks"
import { cn } from "@/lib/utils"
import { CartoonPaperDoll } from "@/components/character/cartoon-paper-doll"
import { CartoonCreatorPanel } from "@/components/character/cartoon-creator-panel"
import {
  colorsFromLegacyLook,
  readCreatorDraft,
  resolveCreatorLayers,
  writeCreatorDraft,
} from "@/lib/game/cartoon-creator"

function LookAccordion({
  title,
  summary,
  defaultOpen,
  children,
}: {
  title: string
  summary: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details
      className="rounded-2xl border border-border/80 bg-card/20 px-3 open:pb-3"
      {...(defaultOpen ? { open: true } : {})}
    >
      <summary className="min-h-11 flex cursor-pointer list-none items-center justify-between gap-2 py-2 text-base [&::-webkit-details-marker]:hidden">
        <span className="font-display text-foreground shrink-0">{title}</span>
        <span className="text-muted-foreground text-sm truncate text-right">{summary}</span>
      </summary>
      <div className="space-y-3 pt-1">{children}</div>
    </details>
  )
}

function ChipSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-base text-muted-foreground mb-2">{label}</p>
      {children}
    </div>
  )
}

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

type HeroArchetypeRow<T> = T & { preset?: { character_class: string; label?: string } }

export function HeroSteps<T extends { id: string; title: string; tagline: string; preset?: { character_class: string; label?: string } }>({
  archetypes,
  submitting,
  saveFailed = false,
  onAdvanced,
  onBegin,
  recommendedId,
  tideglassOpening = false,
  initialStep = 1,
  initialName = "",
  startRandomized = false,
}: {
  archetypes: readonly T[]
  submitting: boolean
  saveFailed?: boolean
  onAdvanced: () => void
  onBegin: (archetype: T, name: string, meta: CharacterMeta) => void
  portraitSlot?: React.ReactNode
  recommendedId?: string
  tideglassOpening?: boolean
  initialStep?: number
  initialName?: string
  startRandomized?: boolean
}) {
  const seeded = startRandomized ? randomHeroSelection(() => 0.42) : null
  const recommended = archetypes.find((row) => row.id === recommendedId)
  const firstId = seeded?.presetId ?? recommended?.id ?? archetypes[0]?.id ?? "enchantress"
  const opening = seeded?.selection ?? selectionForPreset(firstId)
  const openingLook = seeded ? randomAppearance(() => 0.42) : presetAppearance(firstId)
  const openingLegacy = presetLegacyLook(firstId)
  const presetNameFor = (id: string) => {
    const row = archetypes.find((a) => a.id === id) as HeroArchetypeRow<T> | undefined
    return row?.preset?.label?.trim() ?? ""
  }
  const [flow, setFlow] = useState<"archetype" | "name" | "customize">(() => {
    if (initialStep >= 3) return "customize"
    if (initialStep === 2) return "name"
    return "archetype"
  })
  const [step, setStep] = useState(() => (initialStep >= 3 ? Math.min(6, Math.max(3, initialStep)) : 3))
  const [spriteDetails, setSpriteDetails] = useState("00000")
  const heading = useRef<HTMLHeadingElement>(null)
  const [editingReview, setEditingReview] = useState(false)
  const [quickReview, setQuickReview] = useState(false)
  const page = flow === "customize" ? step : flow === "name" ? 2 : 1
  const previousStep = useRef(page)
  // Focus before paint. A delayed frame can steal the player's next keystroke
  // after Back or Edit brings a text field into view.
  useLayoutEffect(() => {
    if (previousStep.current === page) return
    previousStep.current = page
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [page])
  const [archetypeId, setArchetypeId] = useState(firstId)
  const [selection, setSelection] = useState<HeroSelection>(opening)
  const [traits, setTraits] = useState<(typeof TRAITS)[number]["id"][]>(() => [...opening.traitIds])
  const [appearance, setAppearance] = useState<CharacterAppearance>(openingLook)
  const [gender, setGender] = useState<CharacterGender>("woman")
  const [pronouns, setPronouns] = useState("she/her")
  const [pronounsTouched, setPronounsTouched] = useState(false)
  const [name, setName] = useState(() => initialName || presetNameFor(firstId))
  const [legacy] = useState(openingLegacy)
  const [hair, setHair] = useState(legacy.hair)
  const [eyes, setEyes] = useState(legacy.eyes)
  const [skinTone, setSkinTone] = useState(legacy.skinTone)
  const [palette, setPalette] = useState(legacy.palette)
  const [love, setLove] = useState<LoveInterestPreference>("anyone")
  const [nameError, setNameError] = useState<string | null>(null)
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>()
  const [accessoryId, setAccessoryId] = useState<string | null>(null)
  const harborLook = walkingLook(appearance, skinTone, hair, palette, eyes, spriteDetails)
  function editSprite(value: string) {
    const change = editWalkingLook(harborLook, value)
    if (!change) return
    if (change.skinTone) setSkinTone(change.skinTone)
    if (change.hair) setHair(change.hair)
    if (change.palette) setPalette(change.palette)
    if (change.eyes) setEyes(change.eyes)
    setAppearance((current) => ({ ...current, ...change.body }))
    setSpriteDetails(change.details)
  }

  const chooseGender = (id: CharacterGender) => {
    setGender(id)
    if (!pronounsTouched) setPronouns(defaultPronounsForGender(id))
  }
  const choosePronouns = (value: string) => {
    setPronouns(value)
    setPronounsTouched(true)
  }

  const archetype = useMemo(
    () => archetypes.find((a) => a.id === archetypeId) ?? archetypes[0]!,
    [archetypes, archetypeId],
  )

  const port = firstPort(archetype.preset?.character_class ?? "", appearance.lineage)
  const arrival = arrivals[port]
  const changeClass = useCallback((id: string) => {
    const next = selectionForPreset(id)
    setArchetypeId(id)
    setSelection(next)
    setTraits([...next.traitIds])
  }, [])

  const applyPreset = useCallback((id: string) => {
    changeClass(id)
    if (tideglassOpening) return
    const look = presetAppearance(id)
    setAppearance(look)
    const leg = presetLegacyLook(id)
    setHair(leg.hair)
    setEyes(leg.eyes)
    setSkinTone(leg.skinTone)
    setPalette(leg.palette)
  }, [changeClass, tideglassOpening])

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
      harborLook,
      ...(portraitUrl ? { portraitUrl } : {}),
    }
  }, [appearance, archetype, archetypeId, eyes, gender, hair, harborLook, love, palette, portraitUrl, pronouns, selection, skinTone])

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

  const reviewRows = [
    { step: 2, label: "Identity", text: `${name.trim()} · ${pronouns}` },
    { step: 3, label: "Appearance", text: `${LINEAGE_LABELS[appearance.lineage]} · ${ATTIRE_LABELS[appearance.attire]} · ${appearance.features.map(f => FEATURE_LABELS[f]).join(", ") || "No special features"}` },
    { step: 4, label: "Personality", text: [
      voiceById(selection.voiceId).card, selection.traitIds.map(id => traitById(id).card).join(", "),
      `Fears ${fearById(selection.fearId).card}`, `Wants ${desireById(selection.desireId).card}`, backstoryById(selection.backstoryId).card,
    ].join(" · ") },
    { step: 5, label: "Kit and bonds", text: [
      kitById(selection.kitId).card, `Drawn to ${love}`, dynamicById(selection.dynamicId).card, paceNoteForId(selection.paceId),
    ].join(" · ") },
  ]

  const nameBlocked = heroNameDecision(name).blocked || !name.trim()

  const hairLabel = HAIR_SWATCHES.find((sw) => sw.id === hair)?.label ?? hair
  const eyeLabel = EYE_SWATCHES.find((sw) => sw.id === eyes)?.label ?? eyes
  const skinLabel = SKIN_SWATCHES.find((sw) => sw.id === skinTone)?.label ?? skinTone
  const paletteLabel = PALETTE_SWATCHES.find((sw) => sw.id === palette)?.label ?? palette
  const featureSummary =
    appearance.features.length > 0
      ? appearance.features.map((f) => FEATURE_LABELS[f]).join(", ")
      : "None chosen"

  const suggestId = recommended?.id ?? "enchantress"

  const cartoonLayers = useMemo(
    () => resolveCreatorLayers(appearance, { accessoryId }),
    [accessoryId, appearance],
  )
  const cartoonColors = useMemo(
    () => colorsFromLegacyLook(skinTone, hair, eyes),
    [eyes, hair, skinTone],
  )

  useEffect(() => {
    if (flow !== "customize") return
    const draft = readCreatorDraft()
    if (!draft || draft.archetypeId !== archetypeId) return
    setAppearance(draft.appearance)
    setHair(draft.hair)
    setEyes(draft.eyes)
    setSkinTone(draft.skinTone)
    setPalette(draft.palette)
    if (draft.name.trim()) setName(draft.name)
    if (draft.accessoryId !== undefined) setAccessoryId(draft.accessoryId)
  }, [archetypeId, flow])

  useEffect(() => {
    if (flow !== "customize") return
    writeCreatorDraft({
      archetypeId,
      appearance,
      hair,
      eyes,
      skinTone,
      palette,
      name,
      accessoryId,
    })
  }, [accessoryId, appearance, archetypeId, eyes, flow, hair, name, palette, skinTone])

  if (flow === "archetype") {
    return (
      <div className="min-h-[100dvh] overflow-x-hidden bg-background">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <h1 ref={heading} tabIndex={-1} className="outline-none font-display text-xl font-semibold text-primary mb-4">
            Choose your hero
          </h1>
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-2 pb-4">
            {archetypes.map((row) => (
              <button
                key={row.id}
                type="button"
                aria-pressed={archetypeId === row.id}
                disabled={submitting}
                onClick={() => {
                  applyPreset(row.id)
                  const label = presetNameFor(row.id)
                  if (label) setName(label)
                }}
                className={cn(
                  "min-h-11 w-full rounded-2xl border px-3 py-3 text-left text-base flex gap-3 items-center",
                  archetypeId === row.id ? "border-primary bg-primary/10" : "border-border",
                )}
              >
                <PaintedArchetype id={row.id} />
                <span className="min-w-0">
                  <span className="font-display block text-primary">{row.title}</span>
                  {row.id === suggestId ? (
                    <span className="block text-sm text-primary">Suggested</span>
                  ) : null}
                  <span className="text-muted-foreground text-base">{row.tagline}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="shrink-0 pt-2 border-t border-border/60">
            <PrimaryAction disabled={submitting} onClick={() => setFlow("name")}>
              Continue
            </PrimaryAction>
          </div>
        </div>
      </div>
    )
  }

  if (flow === "name") {
    const nameFeedback =
      name && nameBlocked
        ? name.trim()
          ? "Choose a different hero name."
          : "Enter a name with at least one visible character."
        : nameError
    return (
      <div className="min-h-[100dvh] overflow-x-hidden bg-background">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            className="min-h-11 w-fit text-base text-muted-foreground mb-2"
            disabled={submitting}
            onClick={() => setFlow("archetype")}
          >
            Back
          </button>
          <h1 ref={heading} tabIndex={-1} className="outline-none font-display text-xl font-semibold text-primary mb-2">
            Name your hero
          </h1>
          <p className="text-base text-muted-foreground mb-4">
            {archetype.title} · begins at {placeLabel(arrival.location)}
          </p>
          <label htmlFor="hero-name-quick" className="sr-only">
            Hero name
          </label>
          <Input
            id="hero-name-quick"
            maxLength={60}
            autoComplete="nickname"
            enterKeyHint="go"
            value={name}
            disabled={submitting}
            aria-invalid={Boolean(nameFeedback)}
            className="text-base min-h-11 mb-2"
            onChange={(event) => {
              setName(event.target.value)
              setNameError(null)
            }}
          />
          {nameFeedback ? <p role="alert">{nameFeedback}</p> : null}
          {saveFailed ? (
            <p role="alert" className="mb-2">
              We couldn’t confirm your save. Retry to check for your hero before creating one.
            </p>
          ) : null}
          <div className="mt-auto shrink-0 flex flex-col gap-2 pt-4 border-t border-border/60">
            <PrimaryAction
              disabled={submitting || nameBlocked}
              onClick={() => {
                if (!nameBlocked) begin()
              }}
            >
              {submitting ? "Saving hero…" : saveFailed ? "Retry save" : "Begin"}
            </PrimaryAction>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full"
              disabled={submitting}
              onClick={() => {
                setFlow("customize")
                setStep(3)
              }}
            >
              Customize
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-4">
          <p className="text-base text-muted-foreground">{quickReview ? "Review preset" : STEP_TITLES[step - 1]}</p>
          <div aria-hidden className="flex flex-1 gap-1">
            {STEP_TITLES.map((title, index) => (
              <span key={title} className={cn("h-1 flex-1 rounded-full", index < step ? "bg-primary" : "bg-muted")} />
            ))}
          </div>
        </div>
        <h1 ref={heading} tabIndex={-1} className="outline-none font-display text-xl font-semibold text-primary mt-1 mb-4">
          {STEP_TITLES[step - 1]}
        </h1>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-4 pb-4">
          {step === 2 && (
            <>
              <SpritePicker value={harborLook} ancestry={appearance.lineage} onChange={editSprite} />
              <Input
                aria-label="Hero name"
                maxLength={60}
                aria-invalid={Boolean(name.trim() && nameBlocked)}
                value={name}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing && !nameBlocked) {
                    event.preventDefault()
                    setStep(editingReview ? 6 : 3)
                    setEditingReview(false)
                  }
                }}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameError(null)
                }}
                autoComplete="nickname"
                enterKeyHint="next"
                placeholder="Your name"
                className="text-base min-h-11"
              />
              {name.trim() && nameBlocked ? <p role="alert">Choose a different hero name.</p> : null}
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
                    onClick={() => chooseGender(opt.id)}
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
                    onClick={() => choosePronouns(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-3 min-w-0">
              <div className="max-h-[52dvh] min-h-[200px] flex items-center justify-center rounded-2xl border border-border/60 bg-card/25 px-2 py-3">
                <CartoonPaperDoll layers={cartoonLayers} colors={cartoonColors} />
              </div>
              <CartoonCreatorPanel
                appearance={appearance}
                onAppearanceChange={setAppearance}
                hair={hair}
                eyes={eyes}
                skinTone={skinTone}
                accessoryId={accessoryId}
                onHairChange={setHair}
                onEyesChange={setEyes}
                onSkinChange={setSkinTone}
                onAccessoryChange={setAccessoryId}
              />
              <Button type="button" variant="outline" className="min-h-11 w-full" onClick={onAdvanced}>
                <SlidersHorizontal className="size-4" />
                Advanced builder
              </Button>
              <details className="rounded-2xl border border-border/80 bg-card/20 px-3">
                <summary className="min-h-11 flex cursor-pointer list-none items-center py-2 text-base text-muted-foreground [&::-webkit-details-marker]:hidden">
                  More look options
                </summary>
                <div className="space-y-3 pb-3">
              <LookAccordion
                title="Lineage & body"
                summary={`${LINEAGE_LABELS[appearance.lineage]}, ${PRESENTATION_LABELS[appearance.presentation]}, ${BUILD_LABELS[appearance.build]}, ${HEIGHT_LABELS[appearance.height]}`}
                defaultOpen
              >
                <ChipSection label="Lineage">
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
                </ChipSection>
                <ChipSection label="Presentation">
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
                </ChipSection>
                <ChipSection label="Build">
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
                </ChipSection>
                <ChipSection label="Height">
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
                </ChipSection>
              </LookAccordion>
              <LookAccordion
                title="Hair & eyes"
                summary={`${hairLabel} hair, ${eyeLabel} eyes, ${HAIR_LENGTH_LABELS[appearance.hairLength]}, ${HAIR_STYLE_LABELS[appearance.hairStyle]}`}
              >
                <ChipSection label="Hair color">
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
                </ChipSection>
                <ChipSection label="Eyes">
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
                </ChipSection>
                <ChipSection label="Hair length & style">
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
                </ChipSection>
                <ChipSection label="Eye shape">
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
                </ChipSection>
              </LookAccordion>
              <LookAccordion title="Features" summary={featureSummary}>
                <ChipSection label="Features (up to two)">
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
                </ChipSection>
              </LookAccordion>
              <LookAccordion
                title="Style"
                summary={`${skinLabel}, ${paletteLabel}, ${ATTIRE_LABELS[appearance.attire]}, ${VIBE_LABELS[appearance.vibe]}`}
              >
                <ChipSection label="Skin & palette">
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
                </ChipSection>
                <ChipSection label="Attire & vibe">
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
                </ChipSection>
              </LookAccordion>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => setAppearance(randomAppearance())}
              >
                <Shuffle className="size-4" />
                Shuffle look
              </Button>
                </div>
              </details>
            </div>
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
              {tideglassOpening && (
                <section aria-label="First scene" className="rounded-2xl border border-amber-200/35 bg-gradient-to-br from-slate-950 to-teal-950 p-4 text-stone-100">
                  <div className="flex items-center gap-3 text-sm text-teal-100">
                    <span>{placeLabel(arrival.location)} · Dusk</span>
                    <span aria-hidden className="h-px flex-1 bg-teal-100/30" />
                    <span>{arrival.companion}</span>
                  </div>
                  <div className="my-2 flex items-center gap-3">
                    <HarborSprite actor="hero" look={harborLook} ancestry={appearance.lineage} size={64} />
                    <p className="break-words font-display text-2xl text-amber-200">{name.trim()}</p>
                  </div>
                  <p>{arrival.scene}</p>
                  <p className="mt-2 italic">{arrival.dialogue}</p>
                  <details className="mt-3 text-sm">
                    <summary className="min-h-11 cursor-pointer text-amber-200">Preview your first choice</summary>
                    <dl className="mt-2 space-y-2">
                      {tideView(tideStart()).choices.map((choice) => (
                        <div key={choice.id}>
                          <dt className="font-medium text-teal-100">{choice.label}</dt>
                          <dd className="text-stone-300">{choice.stake}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                </section>
              )}
              <div className="max-h-[40dvh] flex items-center justify-center rounded-2xl border border-border/60 bg-card/20 py-2">
                <CartoonPaperDoll layers={cartoonLayers} colors={cartoonColors} breathe={false} />
              </div>
              <section className="rounded-2xl border border-primary/30 bg-card p-4">
                <h2 className="font-display text-xl text-primary">{archetype.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Check your choices before saving this hero to your tale.</p>
                {reviewRows.map(row => (
                  <button type="button" key={row.step} disabled={submitting}
                    aria-label={`Edit ${row.label.toLowerCase()}`} aria-describedby={`review-${row.step}`}
                    className="mt-3 block min-h-11 w-full rounded-lg border-t border-border py-2 text-left hover:bg-primary/5 focus-visible:outline-primary"
                    onClick={() => { setEditingReview(true); setStep(row.step) }}>
                    <span className="flex items-center justify-between gap-2 font-medium text-primary">
                      {row.label}<span className="text-sm underline">Edit</span>
                    </span>
                    <span id={`review-${row.step}`} className="mt-1 block break-words text-base leading-relaxed">{row.text}</span>
                  </button>
                ))}
              </section>
              {saveFailed && (
                <div role="alert" className="rounded-xl border border-amber-300/60 p-4">
                  We couldn’t confirm the save. Your choices are still here. Retry to check for a saved hero before creating one.
                </div>
              )}
              {nameError ? <p className="text-destructive text-base">{nameError}</p> : null}
              {tideglassOpening ? (
                <details>
                  <summary className="min-h-11 cursor-pointer py-3 text-primary">Optional portrait</summary>
                  <CharacterPortraitPreview look={portraitLook} onPortraitUrl={setPortraitUrl} />
                </details>
              ) : <CharacterPortraitPreview look={portraitLook} onPortraitUrl={setPortraitUrl} />}
            </>
          )}
        </div>

        <div className="shrink-0 flex gap-2 items-center pt-2 border-t border-border/60">
          {step === 3 && !editingReview ? (
            <button
              type="button"
              className="min-h-11 text-base text-muted-foreground px-2"
              disabled={submitting}
              onClick={() => setFlow("name")}
            >
              Back
            </button>
          ) : step > 3 && !editingReview ? (
            <button
              type="button"
              className="min-h-11 text-base text-muted-foreground px-2"
              disabled={submitting}
              onClick={() => {
                setStep(quickReview ? 3 : step - 1)
                setQuickReview(false)
              }}
            >
              Back
            </button>
          ) : step === 2 && !editingReview ? (
            <button
              type="button"
              className="min-h-11 text-base text-muted-foreground px-2"
              disabled={submitting}
              onClick={() => setStep(6)}
            >
              Back
            </button>
          ) : (
            <span className="min-h-11 w-12" />
          )}
          {flow === "customize" && step < 6 && !editingReview ? (
            <button
              type="button"
              className="min-h-11 shrink-0 px-2 text-sm text-muted-foreground"
              disabled={submitting}
              onClick={randomizeAll}
            >
              Randomize
            </button>
          ) : null}
          <PrimaryAction
            disabled={
              submitting ||
              (step === 2 && nameBlocked) ||
              (step === 4 && traits.length !== 2) ||
              (step === 6 && submitting)
            }
            onClick={() => {
              if (editingReview) {
                setEditingReview(false)
                setStep(6)
              } else if (step < 6) setStep(step + 1)
              else begin()
            }}
          >
            {step === 6 ? (submitting ? "Saving hero…" : saveFailed ? "Retry save" : "Begin")
              : editingReview ? "Return to review"
              : "Next"}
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
