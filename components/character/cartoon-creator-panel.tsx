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
  hairFrontLayerId,
  outfitLayerId,
} from "@/lib/game/cartoon-creator"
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
        "size-11 shrink-0 rounded-full border-2 transition-[transform,box-shadow] duration-[160ms] ease-[cubic-bezier(.34,1.56,.64,1)]",
        selected ? "border-primary ring-2 ring-primary/40 scale-105" : "border-[#2A1B33]",
      )}
      style={{ backgroundColor: hex }}
    />
  )
}

function OptionThumb({
  selected,
  label,
  onClick,
}: {
  selected: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-[72px] min-w-[72px] max-w-[88px] flex-1 rounded-xl border-2 p-1 text-center text-xs transition-[transform,box-shadow] duration-[160ms] ease-[cubic-bezier(.34,1.56,.64,1)]",
        selected ? "border-primary bg-primary/10 scale-[1.02] shadow-[0_0_0_1px_rgba(242,190,114,.45)]" : "border-[#2A1B33] bg-card/40",
      )}
    >
      <span className="mt-1 block line-clamp-2 leading-tight">{label}</span>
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
        {CATEGORIES.map((cat) => (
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LINEAGES.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.lineage === id}
                label={LINEAGE_LABELS[id]}
                onClick={() => onAppearanceChange({ ...appearance, lineage: id })}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Presentation & build</p>
          <div className="flex flex-wrap gap-2">
            {PRESENTATIONS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={appearance.presentation === id}
                className={cn(
                  "min-h-11 rounded-full border px-3 text-sm",
                  appearance.presentation === id ? "border-primary bg-primary/10" : "border-border",
                )}
                onClick={() => onAppearanceChange({ ...appearance, presentation: id })}
              >
                {PRESENTATION_LABELS[id]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BUILDS.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.build === id}
                label={BUILD_LABELS[id]}
                onClick={() => onAppearanceChange({ ...appearance, build: id })}
              />
            ))}
          </div>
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

      {category === "face" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Eye shape</p>
          <div className="grid grid-cols-2 gap-2">
            {EYE_SHAPES.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.eyeShape === id}
                label={EYE_SHAPE_LABELS[id]}
                onClick={() => onAppearanceChange({ ...appearance, eyeShape: id })}
              />
            ))}
          </div>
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
          <p className="text-xs text-muted-foreground">Face part layers (brows, mouth, marks) are still TODO.</p>
        </div>
      )}

      {category === "hair" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Style</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {HAIR_LAYER_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={activeHairLayer === row.layerId}
                label={row.label}
                onClick={() => onAppearanceChange({ ...appearance, hairStyle: row.hairStyle })}
              />
            ))}
          </div>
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {OUTFIT_LAYER_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={activeOutfitLayer === row.layerId}
                label={row.label}
                onClick={() => onAppearanceChange({ ...appearance, attire: row.attire })}
              />
            ))}
          </div>
        </div>
      )}

      {category === "accessory" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Accessories</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <OptionThumb
              selected={!accessoryId}
              label="None"
              onClick={() => onAccessoryChange(null)}
            />
            {ACCESSORY_OPTIONS.map((row) => (
              <OptionThumb
                key={row.layerId}
                selected={accessoryId === row.layerId}
                label={row.label}
                onClick={() => onAccessoryChange(row.layerId)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}