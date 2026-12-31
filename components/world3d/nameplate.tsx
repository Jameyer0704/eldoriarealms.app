"use client"

import { useMemo } from "react"
import * as THREE from "three"

export function Nameplate({ label, y = 1.95 }: { label: string; y?: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.clearRect(0, 0, 256, 64)
    ctx.fillStyle = "rgba(10,14,24,0.72)"
    ctx.strokeStyle = "rgba(242,190,114,0.35)"
    ctx.lineWidth = 2
    const w = Math.min(240, 24 + label.length * 12)
    const x = (256 - w) / 2
    ctx.beginPath()
    ctx.roundRect(x, 14, w, 36, 16)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = "#f6ecdc"
    ctx.font = "22px Georgia, serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(label, 128, 33)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    return map
  }, [label])

  if (!texture) return null
  return (
    <sprite position={[0, y, 0]} scale={[1.6, 0.4, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}
