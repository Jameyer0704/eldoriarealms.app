"use client"

import {
  ATTIRE_LABELS,
  ATTIRES,
  BUILD_LABELS,
  BUILDS,
  EYE_SHAPE_LABELS,
  EYE_SHAPES,
  HAIR_STYLE_LABELS,
  HAIR_STYLES,
  LINEAGE_LABELS,
  LINEAGES,
  PRESENTATION_LABELS,
  PRESENTATIONS,
  type CharacterAppearance,
  type AttireId,
  type HairStyleId,
} from "@/lib/game/appearance"
import {
  CARTOON_EYE_LEGACY,
  CARTOON_EYE_SWATCHES,
  CARTOON_HAIR_LEGACY,
  CARTOON_HAIR_SWATCHES,
  CARTOON_SKIN_LEGACY,
  CARTOON_SKIN_SWATCHES,
  SHIPPED_CREATOR_ASSETS,
  colorsFromLegacyLook,
  hairFrontLayerId,
  outfitLayerId,
} from "@/lib/game/cartoon-creator"
import { cn } from "@/lib/utils"
import { User, Smile, Sparkles, Shirt } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"

export type CartoonCreatorCategory = "body" | "face" | "hair" | "outfit"

const CATEGORIES: { id: CartoonCreatorCategory; label: string; icon: ReactNode }[] = [
  { id: "body", label: "Body", icon: <User className="size-5" aria-hidden /> },
  { id: "face", label: "Face", icon: <Smile className="size-5" aria-hidden /> },
  { id: "hair", label: "Hair", icon: <Sparkles className="size-5" aria-hidden /> },
  { id: "outfit", label: "Outfit", icon: <Shirt className="size-5" aria-hidden /> },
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
  children,
}: {
  selected: boolean
  label: string
  onClick: () => void
  children?: ReactNode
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
      {children}
      <span className="mt-1 block line-clamp-2 leading-tight">{label}</span>
    </button>
  )
}

const SHIPPED_HAIR_STYLES = HAIR_STYLES.filter((id) => hairFrontLayerId(id))
const SHIPPED_ATTIRES = ATTIRES.filter((id) => outfitLayerId(id))

export function CartoonCreatorPanel({
  appearance,
  onAppearanceChange,
  hair,
  eyes,
  skinTone,
  onHairChange,
  onEyesChange,
  onSkinChange,
}: {
  appearance: CharacterAppearance
  onAppearanceChange: (next: CharacterAppearance) => void
  hair: string
  eyes: string
  skinTone: string
  onHairChange: (id: string) => void
  onEyesChange: (id: string) => void
  onSkinChange: (id: string) => void
}) {
  const [category, setCategory] = useState<CartoonCreatorCategory>("body")

  const { hairHex, skinHex } = useMemo(() => {
    const colors = colorsFromLegacyLook(skinTone, hair, eyes)
    return { hairHex: colors.hairHex, skinHex: colors.skinHex }
  }, [eyes, hair, skinTone])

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
          <p className="text-sm text-muted-foreground">Presentation</p>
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
          <p className="text-sm text-muted-foreground">Build</p>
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
          {SHIPPED_CREATOR_ASSETS.bodies.length < 2 ? (
            <p className="text-xs text-muted-foreground">More body shapes arrive with the next art batch.</p>
          ) : null}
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
          <p className="text-xs text-muted-foreground">Face marks and brows ship with dedicated face layers (TODO).</p>
        </div>
      )}

      {category === "hair" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Style</p>
          <div className="grid grid-cols-2 gap-2">
            {SHIPPED_HAIR_STYLES.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.hairStyle === id}
                label={HAIR_STYLE_LABELS[id]}
                onClick={() => onAppearanceChange({ ...appearance, hairStyle: id as HairStyleId })}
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
          <div className="grid grid-cols-2 gap-2">
            {SHIPPED_ATTIRES.map((id) => (
              <OptionThumb
                key={id}
                selected={appearance.attire === id}
                label={ATTIRE_LABELS[id]}
                onClick={() => onAppearanceChange({ ...appearance, attire: id as AttireId })}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Armor-lite, court, and romance sets pending art.</p>
        </div>
      )}
    </div>
  )
}