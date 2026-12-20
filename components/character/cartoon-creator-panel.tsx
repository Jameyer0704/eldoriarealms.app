"use client"

import {
  BUILD_LABELS,
  BUILDS,
  EYE_SHAPE_LABELS,
  EYE_SHAPES,
  LINEAGE_LABELS,
  LINEAGES,
  PRESENTATION_LABELS,
  PRESENTATIONS,
  type CharacterAppearance,
} from "@/lib/game/appearance"
import {
  ACCESSORY_OPTIONS,
  CARTOON_EYE_LEGACY,
  CARTOON_EYE_SWATCHES,
  CARTOON_HAIR_LEGACY,
  CARTOON_HAIR_SWATCHES,
  CARTOON_SKIN_LEGACY,
  CARTOON_SKIN_SWATCHES,
  HAIR_LAYER_OPTIONS,
  OUTFIT_LAYER_OPTIONS,
  bodyLayerId,
  colorsFromLegacyLook,
  creatorDollHasEyeColorLayers,
  creatorDollHasEyeShapeLayers,
  hairFrontLayerId,
  outfitLayerId,
} from "@/lib/game/cartoon-creator"
import {
  creatorV1AccessoryIconSrc,
  creatorV1BuildIconSrc,
  creatorV1EyeShapeIconSrc,
  creatorV1HairIconSrcFromLayerId,
  creatorV1LineageIconSrc,
  creatorV1OutfitIconSrcFromLayerId,
  creatorV1PresentationIconSrc,
} from "@/lib/character-creator/creator-v1-art"
import { CreatorV1OptionIcon } from "@/components/character-creator/creator-v1-option-icon"
import { RaceAbilityBonusLine } from "@/components/character-creator/race-ability-bonus-line"
import { lineageToCharacterRace } from "@/lib/game/appearance"
import { cn } from "@/lib/utils"
import { Gem, Shirt, Smile, Sparkles, User } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"

export type CartoonCreatorCategory = "body" | "face" | "hair" | "outfit" | "accessory"

const CATEGORIES: { id: CartoonCreatorCategory; label: string; icon: ReactNode }[] = [
  { id: "body", label: "Body", icon: <User className="size-5" aria-hidden /> },
  { id: "face", label: "Face", icon: <Smile className="size-5" aria-hidden /> },
  { id: "hair", label: "Hair", icon: <Sparkles className="size-5" aria-hidden /> },
  { id: "outfit", label: "Outfit", icon: <Shirt className="size-5" aria-hidden /> },
  { id: "accessory", label: "Extra", icon: <Gem className="size-5" aria-hidden /> },
]

const FACE_CONTROLS_AVAILABLE = creatorDollHasEyeShapeLayers() || creatorDollHasEyeColorLayers()

function SwatchCircle({
  hex,
  selected,
  label,
  onClick,
}: {
  hex: string
  selected: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 p-1.5 transition-[transform,box-shadow] duration-[160ms] ease-[cubic-bezier(.34,1.56,.64,1)]",
        selected ? "border-primary ring-2 ring-primary/40 scale-105" : "border-[color:var(--el-outline,#2A1B33)]",
      )}
    >
      <span className="block size-8 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
    </button>
  )
}

function OptionTileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-2 sm:grid-cols-3">{children}</div>
}

function OptionThumb({
  selected,
  label,
  onClick,
  imageSrc,
  caption,
}: {
  selected: boolean
  label: string
  onClick: () => void
  imageSrc?: string
  caption?: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-col items-center gap-1 rounded-xl border-2 p-1 text-center transition-[transform,box-shadow] duration-[160ms] ease-[cubic-bezier(.34,1.56,.64,1)]",
        selected
          ? "border-primary bg-primary/10 shadow-[0_0_0_1px_rgba(242,190,114,.45)]"
          : "border-[color:var(--el-outline,#2A1B33)] bg-card/40",
      )}
    >
      <span className="flex min-h-8 min-w-8 items-center justify-center rounded-md border border-[color:var(--el-outline,#2A1B33)]/60 bg-muted/25 p-1">
        {imageSrc ? (
          <CreatorV1OptionIcon src={imageSrc} alt="" size={28} />
        ) : (
          <span className="px-0.5 text-[10px] leading-tight text-muted-foreground">{label.slice(0, 1)}</span>
        )}
      </span>
      <span className="line-clamp-2 w-full text-xs leading-tight">{label}</span>
      {caption ? <span className="w-full">{caption}</span> : null}
    </button>
  )
}

export function CartoonCreatorPanel({
  appearance,
  onAppearanceChange,
  hair,
  eyes,
  skinTone,
  accessoryId,
  onHairChange,
  onEyesChange,
  onSkinChange,
  onAccessoryChange,
}: {
  appearance: CharacterAppearance
  onAppearanceChange: (next: CharacterAppearance) => void
  hair: string
  eyes: string
  skinTone: string
  accessoryId: string | null
  onHairChange: (id: string) => void
  onEyesChange: (id: string) => void
  onSkinChange: (id: string) => void
  onAccessoryChange: (id: string | null) => void
}) {
  const [category, setCategory] = useState<CartoonCreatorCategory>("body")

  const { hairHex, skinHex } = useMemo(() => {
    const colors = colorsFromLegacyLook(skinTone, hair, eyes)
    return { hairHex: colors.hairHex, skinHex: colors.skinHex }
  }, [eyes, hair, skinTone])

  const activeHairLayer = hairFrontLayerId(appearance.hairStyle)
  const activeOutfitLayer = outfitLayerId(appearance.attire)
  const activeBodyLayer = bodyLayerId(appearance.presentation, appearance.build)

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {CATEGORIES.filter((cat) => cat.id !== "face" || FACE_CONTROLS_AVAILABLE).map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={cn(
              "min-h-11 min-w-11 shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-xl border px-3 text-xs",
              category === cat.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground",
            )}
          >
            {cat.icon}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {category === "body" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Lineage</p>
          <OptionTileGrid>
            {LINEAGES.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.lineage === id}
                label={LINEAGE_LABELS[id]}
                imageSrc={creatorV1LineageIconSrc(id)}
                caption={
                  <RaceAbilityBonusLine
                    race={lineageToCharacterRace(id)}
                    className="line-clamp-2 font-normal text-muted-foreground"
                  />
                }
                onClick={() => onAppearanceChange({ ...appearance, lineage: id })}
              />
            ))}
          </OptionTileGrid>
          <p className="text-sm text-muted-foreground">Presentation</p>
          <OptionTileGrid>
            {PRESENTATIONS.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.presentation === id}
                label={PRESENTATION_LABELS[id]}
                imageSrc={creatorV1PresentationIconSrc(id)}
                onClick={() => onAppearanceChange({ ...appearance, presentation: id })}
              />
            ))}
          </OptionTileGrid>
          <p className="text-sm text-muted-foreground">Build</p>
          <OptionTileGrid>
            {BUILDS.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.build === id}
                label={BUILD_LABELS[id]}
                imageSrc={creatorV1BuildIconSrc(id)}
                onClick={() => onAppearanceChange({ ...appearance, build: id })}
              />
            ))}
          </OptionTileGrid>
          <p className="text-xs text-muted-foreground">
            Body layer: {activeBodyLayer.replace(/^body-|-base$/g, "").replace(/-/g, " ")}
          </p>
          <p className="text-sm text-muted-foreground">Skin tone</p>
          <div className="flex flex-wrap gap-2">
            {CARTOON_SKIN_SWATCHES.map((sw) => (
              <SwatchCircle
                key={sw.id}
                hex={sw.hex}
                label={sw.label}
                selected={skinHex === sw.hex}
                onClick={() => onSkinChange(CARTOON_SKIN_LEGACY[sw.label] ?? sw.label)}
              />
            ))}
          </div>
        </div>
      )}

      {category === "face" && FACE_CONTROLS_AVAILABLE && (
        <div className="space-y-3">
          {creatorDollHasEyeShapeLayers() ? (
            <>
              <p className="text-sm text-muted-foreground">Eye shape</p>
              <OptionTileGrid>
                {EYE_SHAPES.map((id) => (
                  <OptionThumb
                    key={id}
                    selected={appearance.eyeShape === id}
                    label={EYE_SHAPE_LABELS[id]}
                    imageSrc={creatorV1EyeShapeIconSrc(id)}
                    onClick={() => onAppearanceChange({ ...appearance, eyeShape: id })}
                  />
                ))}
              </OptionTileGrid>
            </>
          ) : null}
          {creatorDollHasEyeColorLayers() ? (
            <>
              <p className="text-sm text-muted-foreground">Eye color</p>
              <div className="flex flex-wrap gap-2">
                {CARTOON_EYE_SWATCHES.map((sw) => (
                  <SwatchCircle
                    key={sw.id}
                    hex={sw.hex}
                    label={sw.label}
                    selected={eyes === (CARTOON_EYE_LEGACY[sw.label] ?? sw.label)}
                    onClick={() => onEyesChange(CARTOON_EYE_LEGACY[sw.label] ?? sw.label)}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}

      {category === "hair" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Style</p>
          <OptionTileGrid>
            {HAIR_LAYER_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={activeHairLayer === row.layerId}
                label={row.label}
                imageSrc={creatorV1HairIconSrcFromLayerId(row.layerId)}
                onClick={() => onAppearanceChange({ ...appearance, hairStyle: row.hairStyle })}
              />
            ))}
          </OptionTileGrid>
          <p className="text-sm text-muted-foreground">Hair color</p>
          <div className="flex flex-wrap gap-2">
            {CARTOON_HAIR_SWATCHES.map((sw) => (
              <SwatchCircle
                key={sw.id}
                hex={sw.hex}
                label={sw.label}
                selected={hairHex === sw.hex}
                onClick={() => onHairChange(CARTOON_HAIR_LEGACY[sw.label] ?? sw.label)}
              />
            ))}
          </div>
        </div>
      )}

      {category === "outfit" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Outfit</p>
          <OptionTileGrid>
            {OUTFIT_LAYER_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={activeOutfitLayer === row.layerId}
                label={row.label}
                imageSrc={creatorV1OutfitIconSrcFromLayerId(row.layerId)}
                onClick={() => onAppearanceChange({ ...appearance, attire: row.attire })}
              />
            ))}
          </OptionTileGrid>
        </div>
      )}

      {category === "accessory" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Accessories</p>
          <OptionTileGrid>
            <OptionThumb
              selected={!accessoryId}
              label="None"
              imageSrc={creatorV1AccessoryIconSrc(null)}
              onClick={() => onAccessoryChange(null)}
            />
            {ACCESSORY_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={accessoryId === row.layerId}
                label={row.label}
                imageSrc={creatorV1AccessoryIconSrc(row.layerId)}
                onClick={() => onAccessoryChange(row.layerId)}
              />
            ))}
          </OptionTileGrid>
        </div>
      )}
    </div>
  )
}