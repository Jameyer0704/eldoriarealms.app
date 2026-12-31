"use client"

import { useEffect, useId, useRef, useState } from "react"
import styles from "@/components/story/story.module.css"

const RULES = [
  {
    term: "Choices",
    body: "Pick a Romantic, Adventure, or Tactical path, or type your own action. The story answers what you actually do.",
  },
  {
    term: "d20",
    body: "Risky moments roll a twenty-sided die. Add your bonus and try to meet the target number. High rolls are better.",
  },
  {
    term: "Hit Points",
    body: "Hit Points measure how much harm your hero can take. Rest and healing restore them.",
  },
  {
    term: "Locked roads",
    body: "Some places open later in the story. If a road is closed, the composer will say so plainly.",
  },
]

export function RulesDrawer() {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const panelId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className={styles.rulesRoot}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.rulesTrigger}
        aria-label="Rules"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        ?
      </button>
      {open ? (
        <div
          id={panelId}
          className={styles.rulesDrawer}
          data-testid="rules-drawer"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
        >
          <div className={styles.rulesHeader}>
            <h2 id={titleId} className={styles.rulesTitle}>
              How a turn works
            </h2>
            <button
              ref={closeRef}
              type="button"
              className={styles.rulesClose}
              aria-label="Close rules"
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus()
              }}
            >
              Close
            </button>
          </div>
          <dl className={styles.rulesList}>
            {RULES.map((rule) => (
              <div key={rule.term} className={styles.rulesItem}>
                <dt>{rule.term}</dt>
                <dd>{rule.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  )
}
