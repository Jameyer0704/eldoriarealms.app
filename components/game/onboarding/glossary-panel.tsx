"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { searchGlossary, type GlossaryCategory } from "@/lib/game/content/rules-glossary"
import styles from "./onboarding.module.css"

const CATEGORIES: { id: GlossaryCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "dice", label: "Dice" },
  { id: "checks", label: "Checks" },
  { id: "combat", label: "Combat" },
  { id: "character", label: "Hero" },
  { id: "exploration", label: "World" },
]

export function GlossaryPanel({ onClose }: { onClose: () => void }) {
  const titleId = useId()
  const searchId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<GlossaryCategory | "all">("all")
  const results = useMemo(() => searchGlossary(query, { category }), [category, query])

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 })
    searchRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="learn-glossary-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <p className={styles.kicker}>Rules</p>
        <h2 id={titleId} className={styles.title}>
          Glossary
        </h2>
        <p className={styles.muted}>Plain language for the rules Eldoria actually uses.</p>
        <label className={styles.muted} htmlFor={searchId}>
          Search rules
        </label>
        <input
          ref={searchRef}
          id={searchId}
          className={styles.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="d20, AC, saving throw…"
          autoComplete="off"
        />
        <div className={styles.schemeRow} role="group" aria-label="Glossary categories">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.ghost}
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className={styles.body}>No matching rules. Try a shorter word, like dice or AC.</p>
          ) : (
            results.map((entry) => (
              <article key={entry.id} className={styles.entry}>
                <h3>{entry.term}</h3>
                <p className={styles.body}>{entry.body}</p>
              </article>
            ))
          )}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onClose}>
            Close glossary
          </button>
        </div>
      </div>
    </div>
  )
}
