"use client"

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react"
import { MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"
import { virtualJoystickVisible } from "@/lib/world2d/input/joystick-visibility"

const STICK_SIZE = 112
const KNOB_SIZE = 48
const MAX_TRAVEL = (STICK_SIZE - KNOB_SIZE) / 2

export type VirtualJoystickProps = {
  onChange: (vector: { x: number; y: number }) => void
  disabled?: boolean
}

export function VirtualJoystick({ onChange, disabled = false }: VirtualJoystickProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const pointerId = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const sync = () => {
      setVisible(virtualJoystickVisible({ width: window.innerWidth, height: window.innerHeight }))
    }
    sync()
    window.addEventListener("resize", sync)
    return () => window.removeEventListener("resize", sync)
  }, [])

  const emitFromEvent = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const root = rootRef.current
      if (!root) return
      const rect = root.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      let dx = event.clientX - cx
      let dy = event.clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist > MAX_TRAVEL) {
        dx = (dx / dist) * MAX_TRAVEL
        dy = (dy / dist) * MAX_TRAVEL
      }
      setKnob({ x: dx, y: dy })
      const nx = dx / MAX_TRAVEL
      const ny = dy / MAX_TRAVEL
      const mag = Math.hypot(nx, ny)
      if (mag < 0.12) onChange({ x: 0, y: 0 })
      else onChange({ x: nx, y: ny })
    },
    [onChange],
  )

  const end = useCallback(() => {
    pointerId.current = null
    setKnob({ x: 0, y: 0 })
    onChange({ x: 0, y: 0 })
  }, [onChange])

  return (
    <div
      ref={rootRef}
      data-testid="world2d-virtual-joystick"
      aria-label="Move"
      role="application"
      className="pointer-events-auto absolute z-30 touch-none select-none"
      style={{
        display: visible ? "block" : "none",
        left: "max(12px, env(safe-area-inset-left))",
        bottom: "max(7.5rem, calc(env(safe-area-inset-bottom) + 6.5rem))",
        width: STICK_SIZE,
        height: STICK_SIZE,
        minWidth: MIN_UI_TAP_TARGET_CSS_PX,
        minHeight: MIN_UI_TAP_TARGET_CSS_PX,
        borderRadius: "9999px",
        background: "rgba(18, 16, 14, 0.45)",
        border: "2px solid rgba(255, 231, 184, 0.55)",
        boxShadow: "0 4px 16px rgba(0,0,0,0.35)",
      }}
      onPointerDown={(event) => {
        if (disabled) return
        event.preventDefault()
        event.stopPropagation()
        pointerId.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        emitFromEvent(event)
      }}
      onPointerMove={(event) => {
        if (pointerId.current !== event.pointerId) return
        event.preventDefault()
        emitFromEvent(event)
      }}
      onPointerUp={(event) => {
        if (pointerId.current !== event.pointerId) return
        end()
      }}
      onPointerCancel={end}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          minWidth: MIN_UI_TAP_TARGET_CSS_PX,
          minHeight: MIN_UI_TAP_TARGET_CSS_PX,
          marginLeft: -KNOB_SIZE / 2,
          marginTop: -KNOB_SIZE / 2,
          borderRadius: "9999px",
          background: "rgba(255, 231, 184, 0.92)",
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  )
}

export default VirtualJoystick
