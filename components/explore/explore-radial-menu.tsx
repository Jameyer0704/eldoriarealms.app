"use client"

import Image from "next/image"
import { useEffect, useId, useMemo, useRef } from "react"

import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { radialActionIconSrc, radialActionLabel, radialActionsForHotspot, type RadialActionVerb } from "@/lib/game/explore/radial-actions"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import radialStyles from "./explore-radial.module.css"

export type ExploreRadialMenuProps = {
  hotspot: ExploreHotspot
  anchorNorm: { x: number; y: number }
  bandSize: { width: number; height: number }
  onSelect: (verb: RadialActionVerb) => void
  onClose: () => void
}

const RING_RADIUS = 96

export function ExploreRadialMenu({ hotspot, anchorNorm, bandSize, onSelect, onClose }: ExploreRadialMenuProps) {
  const reducedMotion = useReducedMotion()
  const menuId = useId()
  const menuRef = useRef<HTMLDivElement>(null)

  const verbs = useMemo(
    () => radialActionsForHotspot(hotspot.actions as RadialActionVerb[]),
    [hotspot.actions],
  )

  const centerX = anchorNorm.x * bandSize.width
  const centerY = anchorNorm.y * bandSize.height

  const clampedCenter = useMemo(() => {
    const margin = RING_RADIUS + 32
    return {
      x: Math.min(bandSize.width - margin, Math.max(margin, centerX)),
      y: Math.min(bandSize.height - margin, Math.max(margin, centerY)),
    }
  }, [bandSize.height, bandSize.width, centerX, centerY])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  useEffect(() => {
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus()
  }, [])

  return (
    <>
      <button type="button" className={radialStyles.radialBackdrop} aria-label="Close action menu" onClick={onClose} />
      <div
        ref={menuRef}
        className={radialStyles.radialMenu}
        style={{ left: clampedCenter.x, top: clampedCenter.y }}
        role="menu"
        aria-labelledby={menuId}
      >
        <div id={menuId} className={radialStyles.radialTitle}>
          {hotspot.label}
        </div>
        <div className={radialStyles.radialRing}>
          {verbs.map((verb, index) => {
            const angle = (-Math.PI / 2) + (index / Math.max(1, verbs.length)) * Math.PI * 2
            const x = Math.cos(angle) * RING_RADIUS
            const y = Math.sin(angle) * RING_RADIUS
            return (
              <button
                key={verb}
                type="button"
                role="menuitem"
                className={radialStyles.radialAction}
                style={{
                  transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
                  transition: reducedMotion ? undefined : `opacity 120ms ease ${index * 20}ms`,
                }}
                onClick={() => onSelect(verb)}
              >
                <Image src={radialActionIconSrc(verb)} alt="" width={28} height={28} unoptimized />
                <span>{radialActionLabel(verb)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}