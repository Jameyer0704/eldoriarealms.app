"use client"

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PrimaryAction } from "@/components/ui/primary-action"
import { ArchetypePresetThumb } from "@/components/character-creator/archetype-preset-thumb"
import { LivePortraitPreview } from "@/components/character-creator/live-portrait-preview"
import { AncestryPortrait } from "@/components/character-creator/ancestry-portrait"
import { CreatorSaveErrorCard } from "@/components/character-creator/creator-save-error-card"
import { CartoonCreatorPanel } from "@/components/character/cartoon-creator-panel"
import { CreatorMain, CreatorShell } from "@/components/character-creator/creator-shell"
import { TideglassOpeningBlock } from "@/components/character-creator/tideglass-opening"
import { CatalogPick, ChipGrid, SelectChip } from "@/components/character-creator/craft-picks"
import {
  defaultPronounsForGender,
  type CharacterGender,
  type CharacterMeta,
  type LoveInterestPreference,
} from "@/lib/game/character-meta"
import {
  ARCHETYPE_DEFAULT_BACKGROUND,
} from "@/lib/game/story-picks"
import {
  ATTIRE_LABELS,
  FEATURE_LABELS,
  FEATURES,
  HAIR_LENGTH_LABELS,
  HAIR_LENGTHS,
  LINEAGE_LABELS,
  PALETTE_SWATCHES,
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
  backstoryById,
  desireById,
  fearById,
  kitById,
  dynamicById,
  heroNameDecision,
  paceNoteForId,
  randomHeroSelection,
  selectionForPreset,
  traitById,
  voiceById,
  type HeroSelection,
  type PaceId,
} from "@/lib/content/hero"
import { arrivals, firstPort } from "@/lib/game/arrival"
import { placeLabel } from "@/lib/game/place-label"
import { walkingLook } from "@/lib/game/harbor-look"
import { metaFromArchetypePreset } from "@/lib/character-creator/meta-from-archetype"
import { STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import { defaultAccessoryForArchetype } from "@/lib/character-creator/preview-manifest"
import { guidedPresetCardStats } from "@/lib/character-creator/guided-save"
import { formatModifier, formatRacialAbilityBonusLabel, STAT_KEYS } from "@/lib/character-creator/ability-scores"
import { RaceAbilityBonusLine } from "@/components/character-creator/race-ability-bonus-line"
import {
  creatorDollHasFeatureLayers,
  creatorDollHasHairLengthLayers,
} from "@/lib/game/cartoon-creator"
import type { CharacterClass, CharacterRace } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Shuffle, SlidersHorizontal } from "lucide-react"

type FlowScreen = "start" | "name" | "craft" | "review"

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

export type CreatorArchetypeRow = {
  id: string
  title: string
  tagline: string
  preset?: {
    character_class: string
    character_race?: CharacterRace
    label?: string
    strength?: number
    dexterity?: number
    constitution?: number
    intelligence?: number
    wisdom?: number
    charisma?: number
    spells?: readonly string[]
  }
}

function presetForArchetype<T extends CreatorArchetypeRow>(row: T) {
  if (
    row.preset?.character_class &&
    row.preset.character_race &&
    row.preset.strength != null &&
    row.preset.dexterity != null &&
    row.preset.constitution != null &&
    row.preset.intelligence != null &&
    row.preset.wisdom != null &&
    row.preset.charisma != null
  ) {
    return {
      character_class: row.preset.character_class as CharacterClass,
      character_race: row.preset.character_race,
      spells: row.preset.spells ?? [],
      strength: row.preset.strength,
      dexterity: row.preset.dexterity,
      constitution: row.preset.constitution,
      intelligence: row.preset.intelligence,
      wisdom: row.preset.wisdom,
      charisma: row.preset.charisma,
    }
  }
  return STORY_ARCHETYPES.find((entry) => entry.id === row.id)?.preset
}

export function CreatorFlow<T extends CreatorArchetypeRow>({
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
  recommendedId?: string
  tideglassOpening?: boolean
  initialStep?: number
  initialName?: string
  startRandomized?: boolean
}) {
  const seeded = startRandomized ? randomHeroSelection(() => 0.42) : null
  const recommended = archetypes.find((row) => row.id === recommendedId)
  const firstId = seeded?.presetId ?? recommended?.id ?? archetypes[0]?.id ?? "enchantress"

  const resolveScreen = (): FlowScreen => {
    if (initialStep >= 6) return "review"
    if (initialStep >= 3) return "craft"
    if (initialStep === 2) return "name"
    return "start"
  }

  const [screen, setScreen] = useState<FlowScreen>(resolveScreen)
  const heading = useRef<HTMLHeadingElement>(null)
  const previousScreen = useRef(screen)

  useLayoutEffect(() => {
    if (previousScreen.current === screen) return
    previousScreen.current = screen
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [screen])

  const openingLook = seeded ? randomAppearance(() => 0.42) : presetAppearance(firstId)
  const openingLegacy = presetLegacyLook(firstId)
  const opening = seeded?.selection ?? selectionForPreset(firstId)

  const presetNameFor = (id: string) => {
    const row = archetypes.find((a) => a.id === id)
    return row?.preset?.label?.trim() ?? ""
  }

  const [archetypeId, setArchetypeId] = useState(firstId)
  const [selection, setSelection] = useState<HeroSelection>(opening)
  const [traits, setTraits] = useState<(typeof TRAITS)[number]["id"][]>(() => [...opening.traitIds])
  const [appearance, setAppearance] = useState<CharacterAppearance>(openingLook)
  const openingPreset = STORY_ARCHETYPES.find((row) => row.id === firstId)?.preset
  const [gender, setGender] = useState<CharacterGender>(openingPreset?.gender ?? "woman")
  const [pronouns, setPronouns] = useState<string>(openingPreset?.pronouns ?? "she/her")
  const [pronounsTouched, setPronounsTouched] = useState(false)
  const [name, setName] = useState(() => initialName || presetNameFor(firstId))
  const lastPresetNameRef = useRef(presetNameFor(firstId))
  const [hair, setHair] = useState(openingLegacy.hair)
  const [eyes, setEyes] = useState(openingLegacy.eyes)
  const [skinTone, setSkinTone] = useState(openingLegacy.skinTone)
  const [palette, setPalette] = useState(openingLegacy.palette)
  const [love, setLove] = useState<LoveInterestPreference>("anyone")
  const [nameError, setNameError] = useState<string | null>(null)
  const [spriteDetails] = useState("00000")
  const [accessoryChoice, setAccessoryChoice] = useState<string | null | undefined>(undefined)
  const accessoryId =
    accessoryChoice === undefined ? defaultAccessoryForArchetype(archetypeId) : accessoryChoice

  const archetype = useMemo(
    () => archetypes.find((a) => a.id === archetypeId) ?? archetypes[0]!,
    [archetypes, archetypeId],
  )

  const port = firstPort(archetype.preset?.character_class ?? "", appearance.lineage)
  const arrival = arrivals[port]
  const harborLook = walkingLook(appearance, skinTone, hair, palette, eyes, spriteDetails)

  const applyPreset = useCallback(
    (id: string) => {
      setArchetypeId(id)
      const next = selectionForPreset(id)
      setSelection(next)
      setTraits([...next.traitIds])
      const look = presetAppearance(id)
      setAppearance(look)
      const leg = presetLegacyLook(id)
      setHair(leg.hair)
      setEyes(leg.eyes)
      setSkinTone(leg.skinTone)
      setPalette(leg.palette)
      setAccessoryChoice(undefined)
      const label = presetNameFor(id)
      if (label) {
        const previousPresetName = lastPresetNameRef.current
        lastPresetNameRef.current = label
        setName((current) => {
          const trimmed = current.trim()
          if (!trimmed || trimmed === previousPresetName) return label
          return current
        })
      }
      const preset = STORY_ARCHETYPES.find((row) => row.id === id)?.preset
      if (preset) {
        setGender(preset.gender)
        if (!pronounsTouched) setPronouns(preset.pronouns)
      }
    },
    [pronounsTouched],
  )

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
      accessoryId,
    }
  }, [accessoryId, appearance, archetype, archetypeId, eyes, gender, hair, harborLook, love, palette, pronouns, selection, skinTone])

  const begin = (heroName?: string) => {
    const decision = heroNameDecision(heroName ?? name)
    if (decision.blocked || !decision.name) {
      setNameError("That name can't be used.")
      return
    }
    setNameError(null)
    onBegin(archetype, decision.name, draftMeta())
  }

  const [lastStart, setLastStart] = useState<[T, string, CharacterMeta] | null>(null)
  const playNow = (id: string) => {
    if (submitting) return
    const arch = archetypes.find((a) => a.id === id) ?? archetypes[0]!
    const presetLabel = presetNameFor(id) || arch.title
    const current = name.trim()
    const customized = Boolean(current) && current !== lastPresetNameRef.current && current !== presetLabel
    const label = customized ? current : presetLabel
    const decision = heroNameDecision(label)
    if (decision.blocked || !decision.name) {
      setNameError("Choose a different hero name.")
      document.getElementById("hero-name-start")?.focus()
      return
    }
    setNameError(null)
    applyPreset(id)
    const submission: [T, string, CharacterMeta] = [arch, decision.name, metaFromArchetypePreset(id, arch.title)]
    setLastStart(submission)
    onBegin(...submission)
  }

  const nameBlocked = heroNameDecision(name).blocked || !name.trim()
  const suggestId = recommended?.id ?? "enchantress"

  const previewInput = useMemo(
    () => ({
      appearance,
      hair,
      eyes,
      skinTone,
      archetypeId,
      accessoryId,
    }),
    [accessoryId, appearance, archetypeId, eyes, hair, skinTone],
  )

  const randomizeCraft = () => {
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

  const savedPreset = presetForArchetype(archetype)
  const savedScores = savedPreset ? guidedPresetCardStats(savedPreset) : null
  const reviewRows = [
    { key: "craft", label: "Identity", text: `${name.trim()} · ${pronouns}` },
    ...(savedPreset
      ? [
          { key: "craft", label: "Class", text: savedPreset.character_class },
          {
            key: "craft",
            label: "Race",
            text: `${savedPreset.character_race}${
              formatRacialAbilityBonusLabel(savedPreset.character_race)
                ? ` · ${formatRacialAbilityBonusLabel(savedPreset.character_race)}`
                : ""
            }`,
          },
        ]
      : []),
    ...(savedScores
      ? [
          {
            key: "craft",
            label: "Ability scores",
            text: STAT_KEYS.map(
              (key) => `${key.slice(0, 3).toUpperCase()} ${savedScores[key]} (${formatModifier(savedScores[key])})`,
            ).join(" · "),
          },
        ]
      : []),
    {
      key: "craft",
      label: "Appearance",
      text: `${
        archetype.id === "enchantress" &&
        savedPreset?.character_race === "Half-Elf" &&
        appearance.lineage === "high-elf"
          ? "Half-Elf"
          : LINEAGE_LABELS[appearance.lineage]
      } · ${ATTIRE_LABELS[appearance.attire]} · ${appearance.features.map((f) => FEATURE_LABELS[f]).join(", ") || "No special features"}`,
    },
    {
      key: "craft",
      label: "Personality",
      text: [
        voiceById(selection.voiceId).card,
        selection.traitIds.map((id) => traitById(id).card).join(", "),
        `Fears ${fearById(selection.fearId).card}`,
        `Wants ${desireById(selection.desireId).card}`,
        backstoryById(selection.backstoryId).card,
      ].join(" · "),
    },
    {
      key: "craft",
      label: "Kit and bonds",
      text: [
        kitById(selection.kitId).card,
        `Drawn to ${love}`,
        dynamicById(selection.dynamicId).card,
        paceNoteForId(selection.paceId),
      ].join(" · "),
    },
  ]

  const portraitAside = (
    <LivePortraitPreview input={previewInput} breathe={screen !== "review"} />
  )

  const footer = (node: ReactNode) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">{node}</div>
  )

  if (screen === "start") {
    return (
      <CreatorShell
        footer={footer(
          <>
            <PrimaryAction disabled={submitting} onClick={() => playNow(archetypeId)}>
              Quick start & play
            </PrimaryAction>
            <Button
              type="button"
              variant="outline"
              className="min-h-12 flex-1"
              disabled={submitting}
              onClick={() => setScreen("name")}
            >
              Continue to appearance
            </Button>
          </>,
        )}
      >
        <CreatorMain>
          <h1 ref={heading} tabIndex={-1} className="outline-none font-display text-[22px] font-medium leading-[1.2] text-primary mb-1 lg:text-[26px]">
            Create your hero
          </h1>
          <p className="text-base text-muted-foreground mb-4">
            Quick start saves a ready hero in one tap. Customize when you want every detail.
          </p>
          <div className="mb-4 h-1 overflow-hidden rounded-full bg-[var(--el-overlay)]" aria-hidden="true">
            <div className="h-full w-1/3 bg-[var(--el-gold)]" />
          </div>
          <button
            type="button"
            className="mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/35 text-base text-primary"
            disabled={submitting}
            onClick={onAdvanced}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Advanced hero builder
          </button>
          <label htmlFor="hero-name-start" className="mb-1 block text-sm text-muted-foreground">
            Hero name
          </label>
          <Input
            id="hero-name-start"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "hero-name-start-error" : undefined}
            maxLength={60}
            autoComplete="nickname"
            value={name}
            disabled={submitting}
            className="mb-4 min-h-11 text-base"
            onChange={(event) => {
              setName(event.target.value)
              setNameError(null)
            }}
          />
          {nameError && <p id="hero-name-start-error" role="alert" className="mb-2 text-sm">{nameError}</p>}
          {saveFailed && lastStart && (
            <CreatorSaveErrorCard
              className="mb-2"
              disabled={submitting}
              retryName={lastStart[1]}
              onRetry={() => { if (!submitting) onBegin(...lastStart) }}
            />
          )}
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto overflow-x-hidden pb-4 lg:grid-cols-3">
            {archetypes.map((row) => (
              <ArchetypeCard
                key={row.id}
                row={row}
                selected={archetypeId === row.id}
                suggest={row.id === suggestId}
                submitting={submitting}
                onSelect={() => applyPreset(row.id)}
                onPlay={() => playNow(row.id)}
              />
            ))}
          </div>
        </CreatorMain>
      </CreatorShell>
    )
  }

  if (screen === "name") {
    const nameFeedback =
      name && nameBlocked
        ? name.trim()
          ? "Choose a different hero name."
          : "Enter a name with at least one visible character."
        : nameError
    return (
      <CreatorShell
        footer={footer(
          <>
            <PrimaryAction disabled={submitting || nameBlocked} onClick={() => begin()}>
              {submitting ? "Saving hero…" : saveFailed ? "Retry save" : "Begin"}
            </PrimaryAction>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1"
              disabled={submitting}
              onClick={() => setScreen("craft")}
            >
              Customize
            </Button>
          </>,
        )}
      >
        <CreatorMain>
          <button
            type="button"
            className="mb-2 min-h-11 min-w-11 w-fit px-2 text-base text-muted-foreground"
            disabled={submitting}
            onClick={() => setScreen("start")}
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
            className="mb-2 min-h-11 text-base"
            onChange={(event) => {
              setName(event.target.value)
              setNameError(null)
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing && !nameBlocked) {
                event.preventDefault()
                begin()
              }
            }}
          />
          {nameFeedback ? <p role="alert">{nameFeedback}</p> : null}
          {saveFailed ? (
            <CreatorSaveErrorCard disabled={submitting} onRetry={() => begin()} className="mb-2" />
          ) : null}
        </CreatorMain>
      </CreatorShell>
    )
  }

  if (screen === "craft") {
    return (
      <CreatorShell
        footer={
          <div className="flex flex-row items-center gap-2">
            <button
              type="button"
              className="min-h-11 min-w-11 shrink-0 px-2 text-base text-muted-foreground"
              disabled={submitting}
              onClick={() => setScreen(screen === "craft" && initialStep < 3 ? "name" : "start")}
            >
              Back
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 px-3 text-sm text-muted-foreground"
              disabled={submitting}
              onClick={randomizeCraft}
            >
              <Shuffle className="size-4" aria-hidden />
              <span>Randomize</span>
            </button>
            <PrimaryAction
              disabled={submitting || nameBlocked || traits.length !== 2}
              onClick={() => setScreen("review")}
            >
              Next
            </PrimaryAction>
          </div>
        }
      >
        <CreatorMain aside={portraitAside}>
          <div className="mb-4 lg:hidden">{portraitAside}</div>
          <h1 ref={heading} tabIndex={-1} className="outline-none font-display text-xl font-semibold text-primary mb-4">
            Craft your hero
          </h1>
          <CraftBody
            name={name}
            setName={setName}
            nameBlocked={nameBlocked}
            gender={gender}
            chooseGender={(id: CharacterGender) => {
              setGender(id)
              if (!pronounsTouched) setPronouns(defaultPronounsForGender(id))
            }}
            pronouns={pronouns}
            choosePronouns={(value: string) => {
              setPronouns(value)
              setPronounsTouched(true)
            }}
            appearance={appearance}
            setAppearance={setAppearance}
            hair={hair}
            setHair={setHair}
            eyes={eyes}
            setEyes={setEyes}
            skinTone={skinTone}
            setSkinTone={setSkinTone}
            palette={palette}
            setPalette={setPalette}
            accessoryId={accessoryId}
            setAccessoryId={setAccessoryChoice}
            selection={selection}
            setSelection={setSelection}
            traits={traits}
            toggleTrait={toggleTrait}
            love={love}
            setLove={setLove}
          />
        </CreatorMain>
      </CreatorShell>
    )
  }

  return (
    <CreatorShell
      footer={footer(
        <>
          <button
            type="button"
            className="min-h-11 min-w-11 shrink-0 px-2 text-base text-muted-foreground"
            disabled={submitting}
            onClick={() => setScreen("craft")}
          >
            Back
          </button>
          <PrimaryAction disabled={submitting || nameBlocked} onClick={() => begin()}>
            {submitting ? "Saving hero…" : saveFailed ? "Retry save" : "Begin"}
          </PrimaryAction>
        </>,
      )}
    >
      <CreatorMain
        aside={
          savedPreset ? (
            <AncestryPortrait race={savedPreset.character_race} className="w-full" />
          ) : (
            <LivePortraitPreview input={previewInput} breathe={false} variant="bust" className="w-full" />
          )
        }
      >
        <div className="mb-4 flex items-start gap-3 overflow-hidden">
          {savedPreset ? (
            <AncestryPortrait race={savedPreset.character_race} className="w-36 shrink-0 lg:hidden" />
          ) : (
            <LivePortraitPreview
              input={previewInput}
              breathe={false}
              variant="bust"
              className="w-52 shrink-0 lg:hidden"
            />
          )}
          <h1
            ref={heading}
            tabIndex={-1}
            className="outline-none min-w-0 flex-1 font-display text-xl font-semibold text-primary pt-1 lg:pt-0"
          >
            Review
          </h1>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden pb-4">
          {tideglassOpening ? (
            <TideglassOpeningBlock
              location={arrival.location}
              companion={arrival.companion}
              scene={arrival.scene}
              dialogue={arrival.dialogue}
              heroName={name.trim()}
              harborLook={harborLook}
              lineage={appearance.lineage}
            />
          ) : null}
          <section className="rounded-2xl border border-primary/30 bg-card p-4">
            <h2 className="font-display text-xl text-primary">{archetype.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Check your choices before saving this hero to your tale.</p>
            {reviewRows.map((row) => (
              <button
                type="button"
                key={row.label}
                disabled={submitting}
                aria-label={`Edit ${row.label.toLowerCase()}`}
                className="mt-3 block min-h-11 w-full rounded-lg border-t border-border py-2 text-left hover:bg-primary/5 focus-visible:outline-primary"
                onClick={() => setScreen("craft")}
              >
                <span className="flex items-center justify-between gap-2 font-medium text-primary">
                  {row.label}
                  <span className="text-sm underline">Edit</span>
                </span>
                <span className="mt-1 block break-words text-base leading-relaxed">{row.text}</span>
              </button>
            ))}
          </section>
          {saveFailed ? (
            <CreatorSaveErrorCard disabled={submitting} onRetry={() => begin()} />
          ) : null}
          {nameError ? <p className="text-base text-destructive">{nameError}</p> : null}
        </div>
      </CreatorMain>
    </CreatorShell>
  )
}

function ArchetypeCard<T extends CreatorArchetypeRow>({
  row,
  selected,
  suggest,
  submitting,
  onSelect,
  onPlay,
}: {
  row: T
  selected: boolean
  suggest: boolean
  submitting: boolean
  onSelect: () => void
  onPlay: () => void
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-2xl border p-2 sm:flex-row",
        selected ? "border-primary bg-primary/10" : "border-border",
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        disabled={submitting}
        onClick={onSelect}
        className="flex min-h-11 min-w-0 flex-1 flex-col items-start gap-2 rounded-xl px-1 text-left text-base sm:flex-row sm:items-center"
      >
        <ArchetypePresetThumb id={row.id} />
        <span className="min-w-0">
          <span className="font-display block text-pretty text-primary">{row.title}</span>
          {row.preset?.character_race ? (
            <RaceAbilityBonusLine race={row.preset.character_race} className="block py-0.5" />
          ) : null}
          {suggest ? <span className="block text-sm text-primary">Suggested</span> : null}
          <span className="text-base text-muted-foreground">{row.tagline}</span>
        </span>
      </button>
      <Button
        type="button"
        variant="secondary"
        className="min-h-11 shrink-0 px-4"
        disabled={submitting}
        onClick={onPlay}
      >
        Play
      </Button>
    </div>
  )
}

function CraftBody({
  name,
  setName,
  nameBlocked,
  gender,
  chooseGender,
  pronouns,
  choosePronouns,
  appearance,
  setAppearance,
  hair,
  setHair,
  eyes,
  setEyes,
  skinTone,
  setSkinTone,
  palette,
  setPalette,
  accessoryId,
  setAccessoryId,
  selection,
  setSelection,
  traits,
  toggleTrait,
  love,
  setLove,
}: {
  name: string
  setName: (n: string) => void
  nameBlocked: boolean
  gender: CharacterGender
  chooseGender: (g: CharacterGender) => void
  pronouns: string
  choosePronouns: (p: string) => void
  appearance: CharacterAppearance
  setAppearance: React.Dispatch<React.SetStateAction<CharacterAppearance>>
  hair: string
  setHair: (h: string) => void
  eyes: string
  setEyes: (e: string) => void
  skinTone: string
  setSkinTone: (s: string) => void
  palette: string
  setPalette: (p: string) => void
  accessoryId: string | null
  setAccessoryId: (id: string | null) => void
  selection: HeroSelection
  setSelection: React.Dispatch<React.SetStateAction<HeroSelection>>
  traits: (typeof TRAITS)[number]["id"][]
  toggleTrait: (id: (typeof TRAITS)[number]["id"]) => void
  love: LoveInterestPreference
  setLove: (l: LoveInterestPreference) => void
}) {
  return (
    <div className="space-y-5 pb-4">
      <label className="sr-only" htmlFor="hero-name-craft">
        Hero name
      </label>
      <Input
        id="hero-name-craft"
        aria-label="Hero name"
        maxLength={60}
        value={name}
        aria-invalid={Boolean(name.trim() && nameBlocked)}
        className="min-h-11 text-base"
        autoComplete="nickname"
        onChange={(e) => setName(e.target.value)}
      />
      <ChipGrid label="Gender">
        {GENDER_OPTIONS.map((opt) => (
          <SelectChip key={opt.id} pressed={gender === opt.id} onClick={() => chooseGender(opt.id)}>
            {opt.label}
          </SelectChip>
        ))}
      </ChipGrid>
      <ChipGrid label="Pronouns">
        {PRONOUN_OPTIONS.map((p) => (
          <SelectChip key={p} pressed={pronouns === p} onClick={() => choosePronouns(p)}>
            {p}
          </SelectChip>
        ))}
      </ChipGrid>
      <CartoonCreatorPanel
        appearance={appearance}
        onAppearanceChange={(next) =>
          setAppearance((current) => ({
            ...next,
            features: sanitizeFeatures(next.lineage, current.features),
          }))
        }
        hair={hair}
        eyes={eyes}
        skinTone={skinTone}
        accessoryId={accessoryId}
        onHairChange={setHair}
        onEyesChange={setEyes}
        onSkinChange={setSkinTone}
        onAccessoryChange={setAccessoryId}
      />
      {creatorDollHasHairLengthLayers() ? (
        <ChipGrid label="Hair length">
          {HAIR_LENGTHS.map((id) => (
            <SelectChip
              key={id}
              pressed={appearance.hairLength === id}
              onClick={() => setAppearance((a) => ({ ...a, hairLength: id }))}
            >
              {HAIR_LENGTH_LABELS[id]}
            </SelectChip>
          ))}
        </ChipGrid>
      ) : null}
      <ChipGrid label="Vibe">
        {VIBES.map((id) => (
          <SelectChip
            key={id}
            pressed={appearance.vibe === id}
            onClick={() => setAppearance((a) => ({ ...a, vibe: id }))}
          >
            {VIBE_LABELS[id]}
          </SelectChip>
        ))}
      </ChipGrid>
      <ChipGrid label="Palette">
        {PALETTE_SWATCHES.map((sw) => (
          <SelectChip key={sw.id} pressed={palette === sw.id} onClick={() => setPalette(sw.id)}>
            {sw.label}
          </SelectChip>
        ))}
      </ChipGrid>
      {creatorDollHasFeatureLayers() ? (
        <ChipGrid label="Features (up to two)">
          {legalFeaturesForLineage(appearance.lineage).map((id) => {
            const on = appearance.features.includes(id)
            return (
              <SelectChip
                key={id}
                pressed={on}
                onClick={() =>
                  setAppearance((a) => {
                    const has = a.features.includes(id)
                    const next = has ? a.features.filter((f) => f !== id) : [...a.features, id]
                    return { ...a, features: sanitizeFeatures(a.lineage, next) }
                  })
                }
              >
                {FEATURE_LABELS[id]}
              </SelectChip>
            )
          })}
        </ChipGrid>
      ) : null}
      <CatalogPick title="Voice" rows={VOICES} selected={selection.voiceId} onPick={(id) => setSelection((s) => ({ ...s, voiceId: id }))} />
      <div>
        <p className="mb-2 text-base text-muted-foreground">Traits (pick two)</p>
        {TRAITS.map((row) => (
          <button
            key={row.id}
            type="button"
            aria-pressed={traits.includes(row.id)}
            className={cn(
              "mb-2 min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base",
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
      <CatalogPick
        title="Backstory"
        rows={BACKSTORIES}
        selected={selection.backstoryId}
        onPick={(id) => setSelection((s) => ({ ...s, backstoryId: id }))}
      />
      <CatalogPick title="Kit" rows={KITS} selected={selection.kitId} onPick={(id) => setSelection((s) => ({ ...s, kitId: id }))} />
      <ChipGrid label="Drawn to">
        {LOVE_OPTIONS.map((opt) => (
          <SelectChip key={opt.id} pressed={love === opt.id} onClick={() => setLove(opt.id)}>
            {opt.label}
          </SelectChip>
        ))}
      </ChipGrid>
      <CatalogPick title="Dynamic" rows={DYNAMICS} selected={selection.dynamicId} onPick={(id) => setSelection((s) => ({ ...s, dynamicId: id }))} />
      <ChipGrid label="Pace">
        {PACE_OPTIONS.map((opt) => (
          <SelectChip
            key={opt.id}
            pressed={selection.paceId === opt.id}
            onClick={() => setSelection((s) => ({ ...s, paceId: opt.id }))}
          >
            {opt.label}
          </SelectChip>
        ))}
      </ChipGrid>
    </div>
  )
}
