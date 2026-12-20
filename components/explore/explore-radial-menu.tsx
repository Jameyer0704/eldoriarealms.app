"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { navigateButtons } from "@/components/game/command-form"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import {
  radialActionIconSrc,
  radialActionLabel,
  radialActionsForHotspot,
  type RadialActionVerb,
} from "@/lib/game/explore/radial-actions"
import styles from "./explore-radial.module.css"

export type ExploreRadialMenuProps = {
  id: string
  hotspot: ExploreHotspot
  onSelect: (verb: RadialActionVerb) => void
  onClose: (restoreFocus: boolean) => void
}

export function ExploreRadialMenu({ id, hotspot, onSelect, onClose }: ExploreRadialMenuProps) {
  const firstItem = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState(0)
  const verbs = radialActionsForHotspot(hotspot.actions)

  useEffect(() => {
    firstItem.current?.focus()
  }, [])

  const search = useRef({ query: "", time: 0 })
  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return
    if (!/^[a-z]$/i.test(event.key)) {
      search.current.query = ""
      navigateButtons(event)
      return
    }
    // Standard menu typeahead. Enter/Space still activate the focused button.
    event.preventDefault()
    event.stopPropagation()
    const letter = event.key.toLowerCase()
    const previous = event.timeStamp - search.current.time < 900 ? search.current.query : ""
    const labels = verbs.map((verb) => radialActionLabel(verb).toLowerCase().replaceAll(" ", ""))
    const query = labels.some((label) => label.startsWith(previous + letter))
      ? previous + letter
      : letter
    search.current = { query, time: event.timeStamp }
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')
    const start = query.length === 1 ? active + 1 : active
    for (let offset = 0; offset < labels.length; offset++) {
      const index = (start + offset) % labels.length
      if (labels[index]!.startsWith(query)) {
        buttons[index]?.focus()
        break
      }
    }
  }

  return (
    <div
      className={styles.radialBackdrop}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(true)
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          onClose(false)
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          onClose(true)
        }
      }}
    >
      <div className={styles.layout} data-compact={verbs.length > 6}>
        <div className={styles.radialRing}>
          <div className={styles.radialTitle}>
            {hotspot.label}
            <button type="button" aria-label="Close action menu" onClick={() => onClose(true)}>
              Close
            </button>
          </div>
          <div id={id} role="menu" aria-label={hotspot.label} onKeyDown={onMenuKey}>
            {verbs.map((verb, index) => {
              const angle = (index / verbs.length) * Math.PI * 2
              return (
                <button
                  key={verb}
                  ref={index === 0 ? firstItem : undefined}
                  type="button"
                  role="menuitem"
                  tabIndex={index === active ? 0 : -1}
                  onFocus={() => setActive(index)}
                  className={styles.radialAction}
                  style={{
                    left: `${50 + Math.sin(angle) * 36}%`,
                    top: `${50 - Math.cos(angle) * 38}%`,
                  }}
                  onClick={() => onSelect(verb)}
                >
                  <Image
                    src={radialActionIconSrc(verb)}
                    alt=""
                    width={24}
                    height={24}
                    unoptimized
                  />
                  <span>{radialActionLabel(verb)}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
