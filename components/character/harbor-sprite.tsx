"use client"

import { useId } from "react"
import { ChevronDown } from "lucide-react"
import styles from "./harbor-sprite.module.css"
import { normalize, swatches } from "@/lib/game/harbor-palette"
import { HarborFigure } from "./harbor-figure"
export { defaultHarborLook, harborPalette } from "@/lib/game/harbor-palette"

type Actor = "hero" | "ysra" | "orren" | "mara"
// Each plate is placed at its own origin on a 32 × 42 transparent grid.
type Plate = readonly [x: number, y: number, rows: string]

// Collapse horizontal runs into one path per ink once, even on a busy map.
export function engrave(...layers: Plate[]) {
  const grid = Array.from({ length: 42 }, () => Array<string>(32).fill("."))
  for (const [left, top, rows] of layers) {
    rows
      .trim()
      .split("\n")
      .forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] !== ".") grid[top + y][left + x] = row[x]
        }
      })
  }
  const inks: Record<string, string> = {}
  grid.forEach((line, y) => {
    for (let x = 0; x < line.length; ) {
      const start = x
      const key = line[x++]
      while (x < line.length && line[x] === key) x++
      if (key !== ".") {
        inks[key] = (inks[key] ?? "") + `M${start} ${y}h${x - start}v1H${start}Z`
      }
    }
  })
  return Object.entries(inks)
}

export function HarborPortrait({ look, ancestry, width = 132 }: {
  look: string
  ancestry?: string
  width?: number
}) {
  return (
    <svg width={width} height={Math.round(width * 29 / 35)} viewBox="-19 -91 38 32"
      focusable="false" aria-hidden="true">
      <HarborFigure look={look} ancestry={ancestry} />
    </svg>
  )
}

export function HarborSprite({
  actor,
  look,
  ancestry,
  size = 84,
}: {
  actor: Actor
  look?: string
  ancestry?: string
  size?: number
}) {
  return (
    <svg
      className={styles.sprite}
      viewBox="0 0 32 42"
      width={(size * 32) / 42}
      height={size}
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(16 40) scale(.44)">
        <HarborFigure look={look} ancestry={ancestry} companion={actor === "hero" ? undefined : actor} />
      </g>
    </svg>
  )
}

const presets = [
  ["Lantern", "110000000000"],
  ["Pearl", "231111131031"],
  ["Gale", "302222211122"],
  ["Dusk", "023333332303"],
] as const

const sections = [
  {
    title: "Build and hairstyle",
    rows: [
      [3, "Build", ["Athletic", "Willowy", "Soft", "Compact"]],
      [4, "Hairstyle", ["Loose waves", "Braided crown", "Slicked", "Wild curls"]],
    ],
  },
  {
    title: "Eyes and brows",
    rows: [
      [5, "Eye shape", ["Almond", "Round", "Upturned", "Glowing"]],
      [6, "Eye color", ["Green", "Amber", "Violet", "Storm grey"]],
      [9, "Brows", ["Straight", "Arched", "Bold", "Slanted"]],
    ],
  },
  {
    title: "Features and accessories",
    rows: [
      [7, "Nose", ["Straight", "Rounded", "High bridge", "Upturned"]],
      [8, "Marks", ["None", "Freckles", "Scar", "Moonlit markings"]],
      [10, "Lips", ["Soft", "Full", "Smile", "Deep tint"]],
      [11, "Accessory", ["None", "Hoop", "Circlet", "Glasses"]],
    ],
  },
] as const

export function SpritePicker({
  value,
  onChange,
  ancestry,
}: {
  value: string
  onChange: (look: string) => void
  ancestry?: string
}) {
  const id = useId()
  const look = normalize(value)
  const full = look.padEnd(12, "0")
  const change = (index: number, n: number) => {
    const source = index < 3 ? look : full
    onChange(source.slice(0, index) + n + source.slice(index + 1))
  }
  return (
    <details className={styles.picker}>
      <summary>
        <HarborSprite actor="hero" look={look} ancestry={ancestry} size={48} />
        <span>Change appearance</span>
        <ChevronDown size={17} aria-hidden />
      </summary>
      <div className={styles.preview}>
        <figure>
          <HarborSprite actor="hero" look={look} ancestry={ancestry} size={105} />
          <figcaption>On the map</figcaption>
        </figure>
        <figure>
          <HarborPortrait look={look} ancestry={ancestry} />
          <figcaption>Face preview</figcaption>
        </figure>
      </div>
      <details name={id + "-sections"} className={styles.section}>
        <summary>
          <span>Try a preset</span>
          <ChevronDown size={17} aria-hidden />
        </summary>
        <div className={styles.presets}>
          {presets.map(([name, code]) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === full}
              onClick={() => onChange(code)}
            >
              <HarborSprite actor="hero" look={code} ancestry={ancestry} size={58} />
              {name}
            </button>
          ))}
        </div>
      </details>
      {swatches.map(({ label, colors }, index) => (
        <fieldset key={label}>
          <legend>
            {label} <span>· {colors[Number(look[index])][0]}</span>
          </legend>
          <div className={styles.row}>
            {colors.map(([name, shade, mid, light], n) => (
              <label key={name}>
                <input
                  type="radio"
                  name={id + label}
                  aria-label={name + " " + label.toLowerCase()}
                  value={n}
                  checked={n === Number(look[index])}
                  onChange={() => change(index, n)}
                />
                <span
                  className={styles.swatch}
                  style={{ background: mid, borderLeftColor: shade, borderTopColor: light }}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {sections.map(({ title, rows }) => (
        <details key={title} name={id + "-sections"} className={styles.section}>
          <summary>
            <span>{title}</span>
            <ChevronDown size={17} aria-hidden />
          </summary>
          {rows.map(([index, label, values]) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              <div className={`${styles.row} ${styles.traits}`}>
                {values.map((name, n) => (
                  <label key={name}>
                    <input
                      type="radio"
                      name={id + label}
                      value={n}
                      checked={n === Number(full[index])}
                      onChange={() => change(index, n)}
                    />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </details>
      ))}
    </details>
  )
}
