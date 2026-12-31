"use client"

import { useRef, useState } from "react"

export function VirtualJoystick({
  onChange,
}: {
  onChange: (nx: number, ny: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 35, y: 35 })

  function setFromEvent(clientX: number, clientY: number) {
    const el = root.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = clientX - cx
    let dy = clientY - cy
    const max = rect.width / 2 - 18
    const mag = Math.hypot(dx, dy)
    if (mag > max) {
      dx = (dx / mag) * max
      dy = (dy / mag) * max
    }
    setKnob({ x: 35 + dx, y: 35 + dy })
    onChange(dx / max, dy / max)
  }

  function end() {
    setKnob({ x: 35, y: 35 })
    onChange(0, 0)
  }

  return (
    <div
      ref={root}
      className="world3d-joystick"
      data-testid="world3d-joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setFromEvent(e.clientX, e.clientY)
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        setFromEvent(e.clientX, e.clientY)
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="world3d-joystick-knob" style={{ left: knob.x, top: knob.y }} />
    </div>
  )
}
