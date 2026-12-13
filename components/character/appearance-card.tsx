"use client"

import type { CharacterMeta } from "@/lib/game/character-meta"
import {
  ATTIRE_LABELS,
  HAIR_SWATCHES,
  PALETTE_SWATCHES,
  SKIN_SWATCHES,
  type CharacterAppearance,
} from "@/lib/game/appearance"

function hexForSkin(label?: string): string {
  return SKIN_SWATCHES.find((s) => s.id === label)?.hex ?? "#d4a574"
}
function hexForPalette(label?: string): string {
  return PALETTE_SWATCHES.find((s) => s.id === label)?.hex ?? "#e8b4b8"
}
function hexForHair(label?: string): string {
  return HAIR_SWATCHES.find((s) => s.id === label)?.hex ?? "#8a3e2a"
}

function hairEndY(length: CharacterAppearance["hairLength"]): number {
  switch (length) {
    case "cropped":
      return 110
    case "shoulder":
      return 150
    case "waist":
      return 250
    case "long":
    default:
      return 200
  }
}

export function AppearanceCard({
  meta,
  name,
  className,
}: {
  meta: CharacterMeta
  name?: string
  className?: string
}) {
  const appearance = meta.appearance
  const skin = hexForSkin(meta.skinTone)
  const palette = hexForPalette(meta.palette)
  const hair = hexForHair(meta.hair)
  const hairY = appearance ? hairEndY(appearance.hairLength) : 180
  const features = appearance?.features ?? []
  const label = name?.trim() || "Your character"

  return (
    <svg
      viewBox="0 0 240 320"
      className={className}
      role="img"
      aria-label={label}
    >
      <rect width="240" height="320" fill={palette} opacity="0.35" />
      <ellipse cx="120" cy="145" rx="52" ry="58" fill={skin} />
      <path
        d={`M68 90 Q120 ${hairY - 40} 172 90 L172 ${hairY} Q120 ${hairY + 20} 68 ${hairY} Z`}
        fill={hair}
        opacity="0.92"
      />
      <rect x="40" y="200" width="160" height="100" rx="12" fill={palette} opacity="0.55" />
      {features.includes("pointed-ears") && (
        <>
          <polygon points="62,120 52,95 70,108" fill={skin} aria-hidden />
          <polygon points="178,120 188,95 170,108" fill={skin} aria-hidden />
        </>
      )}
      {features.includes("horns") && (
        <>
          <path d="M88 75 Q82 45 95 65" stroke="#2a2430" strokeWidth="4" fill="none" aria-hidden />
          <path d="M152 75 Q158 45 145 65" stroke="#2a2430" strokeWidth="4" fill="none" aria-hidden />
        </>
      )}
      {features.includes("fae-wings") && (
        <>
          <path d="M40 160 Q10 140 35 200 Q55 175 48 155 Z" fill={palette} opacity="0.7" aria-hidden />
          <path d="M200 160 Q230 140 205 200 Q185 175 192 155 Z" fill={palette} opacity="0.7" aria-hidden />
        </>
      )}
      {features.includes("freckles") && (
        <>
          <circle cx="105" cy="135" r="2" fill="#6b4423" opacity="0.5" aria-hidden />
          <circle cx="128" cy="142" r="2" fill="#6b4423" opacity="0.5" aria-hidden />
          <circle cx="115" cy="150" r="2" fill="#6b4423" opacity="0.5" aria-hidden />
        </>
      )}
      {features.includes("battle-scars") && (
        <line x1="95" y1="125" x2="118" y2="148" stroke="#4a3030" strokeWidth="2" aria-hidden />
      )}
      {features.includes("arcane-tattoos") && (
        <path
          d="M108 165 Q120 175 132 165 Q125 185 108 165"
          stroke="#5c4a8a"
          strokeWidth="2"
          fill="none"
          aria-hidden
        />
      )}
      {features.includes("moonlit-markings") && (
        <>
          <circle cx="100" cy="158" r="2.5" fill="#d5d8e0" opacity="0.8" aria-hidden />
          <circle cx="112" cy="170" r="2" fill="#d5d8e0" opacity="0.7" aria-hidden />
          <circle cx="128" cy="162" r="2" fill="#d5d8e0" opacity="0.7" aria-hidden />
          <circle cx="118" cy="152" r="1.5" fill="#d5d8e0" opacity="0.6" aria-hidden />
        </>
      )}
    </svg>
  )
}