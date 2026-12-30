import { useEffect, useRef } from "react"
import { ChevronDown, X } from "lucide-react"
import type { Creature } from "./catalog"
import styles from "./bestiary.module.css"

export type Pair = readonly [Creature | null, Creature | null]

const fields = [
  ["Type", "kind"],
  ["Armor class", "ac"],
  ["Average HP", "avgHp"],
  ["Challenge rating", "rating"],
  ["Hit dice", "hitDice"],
] as const

interface ComparisonProps {
  open: boolean
  onClose: () => void
  creatures: readonly Creature[]
  pair: Pair
  onChange: (pair: Pair) => void
}

export function CreatureComparison({ open, onClose, creatures, pair, onChange }: ComparisonProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const first = useRef<HTMLSelectElement>(null)
  const [left, right] = pair
  const options = open ? [...creatures].sort((a, b) => a.label.localeCompare(b.label, "en")) : []

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  function choose(index: number, name: string) {
    const next = options.find((entry) => entry.name === name) ?? null
    if (next && next.name === pair[1 - index]?.name) return
    onChange(index === 0 ? [next, pair[1]] : [pair[0], next])
  }

  return (
    <dialog
      ref={dialog}
      className={styles.comparison}
      aria-labelledby="comparison-title"
      onClose={onClose}
    >
      <header>
        <h2 id="comparison-title">Compare creatures</h2>
        <button type="button" aria-label="Close comparison" onClick={() => dialog.current?.close()}>
          <X size={22} aria-hidden />
        </button>
      </header>
      {open && (
        <div className={styles.compareBody}>
          <p>Choose any two creatures. Stats in your encounter may vary.</p>
          <div className={styles.pickers}>
            {pair.map((creature, index) => {
              const label = index === 0 ? "First creature" : "Second creature"
              return (
                <label key={label}>
                  {label}
                  <span className={styles.control}>
                    <select
                      ref={index === 0 ? first : undefined}
                      aria-label={label}
                      value={creature?.name ?? ""}
                      onChange={(event) => choose(index, event.target.value)}
                    >
                      <option value="">Choose…</option>
                      {options.map((entry) => (
                        <option
                          value={entry.name}
                          key={entry.name}
                          disabled={pair[1 - index]?.name === entry.name}
                        >
                          {entry.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} aria-hidden />
                  </span>
                </label>
              )
            })}
          </div>
          {left && right && (
            <table aria-label="Creature reference stats">
              <thead>
                <tr>
                  <th scope="col">Creature</th>
                  <th scope="col">{left.label}</th>
                  <th scope="col">{right.label}</th>
                </tr>
              </thead>
              <tbody>
                {fields.map(([title, key]) => (
                  <tr key={key}>
                    <th scope="row">{title}</th>
                    <td>{left[key]}</td>
                    <td>{right[key]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {pair.some(Boolean) && (
            <button
              type="button"
              onClick={() => {
                onChange([null, null])
                first.current?.focus()
              }}
            >
              Clear comparison
            </button>
          )}
        </div>
      )}
    </dialog>
  )
}
