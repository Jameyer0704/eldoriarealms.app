"use client"

import Image from "next/image"
import { useEffect, useId, useMemo, useRef, type CSSProperties } from "react"
import { X } from "lucide-react"

import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { radialActionIconSrc, radialActionLabel, radialActionsForHotspot, type RadialActionVerb } from "@/lib/game/explore/radial-actions"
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
  const menuId = useId()
  const menuRef = useRef<HTMLDivElement>(null)

  const verbs = useMemo(
    () => radialActionsForHotspot(hotspot.actions as RadialActionVerb[]),
    [hotspot.actions],
  )

  const centerX = anchorNorm.x * bandSize.width
  const centerY = anchorNorm.y * bandSize.height

  const clampedCenter = useMemo(() => {
    const margin = RING_RADIUS + 40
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
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <button type="button" className={radialStyles.radialBackdrop} aria-label="Close action menu" onClick={onClose}>
        <X aria-hidden size={20} />
      </button>
      <div
        ref={menuRef}
        className={radialStyles.radialMenu}
        style={{ "--center-x": `${clampedCenter.x}px`, "--center-y": `${clampedCenter.y}px` } as CSSProperties}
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
                style={{ "--x": `${x}px`, "--y": `${y}px` } as CSSProperties}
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
