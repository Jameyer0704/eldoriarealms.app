"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"

type PlateSlot = {
  id: number
  x: number
  y: number
  w: number
  h: number
  depth: number
}

const plateSlots = new Map<number, PlateSlot>()
let plateSeq = 0

function fitLabel(label: string): string {
  return label.length > 22 ? `${label.slice(0, 20).trimEnd()}…` : label
}

export function Nameplate({ label, y = 1.95, x = 0 }: { label: string; y?: number; x?: number }) {
  const text = fitLabel(label)
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 64
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.clearRect(0, 0, 512, 64)
    ctx.font = "24px Georgia, serif"
    const measured = Math.ceil(ctx.measureText(text).width)
    const w = Math.min(496, Math.max(96, 28 + measured))
    const x = (512 - w) / 2
    ctx.fillStyle = "rgba(10,8,6,0.88)"
    ctx.strokeStyle = "rgba(245,216,150,0.85)"
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(x, 12, w, 40, 16)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = "#f8edd4"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(text, 256, 33)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    return map
  }, [text])

  const sprite = useRef<THREE.Sprite>(null)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const projected = useMemo(() => new THREE.Vector3(), [])
  const slotId = useMemo(() => {
    plateSeq += 1
    return plateSeq
  }, [])

  useEffect(() => () => {
    texture?.dispose()
    plateSlots.delete(slotId)
  }, [slotId, texture])

  useFrame(() => {
    const node = sprite.current
    if (!node) return
    node.getWorldPosition(projected).project(camera)
    const x = ((projected.x + 1) / 2) * size.width
    const yPx = ((1 - projected.y) / 2) * size.height
    const phone = size.width <= 640
    const top = phone ? 132 : 22
    const bottom = size.height * (phone ? 0.4 : 0.38)
    const width = Math.min(168, Math.max(72, 18 + text.length * 7.2))
    const height = 22
    const partyCards = phone
      ? [...document.querySelectorAll("[data-testid=party-rail] > *")].map((node) => node.getBoundingClientRect())
      : []
    const hitsParty = partyCards.some(
      (party) =>
        x + width * 0.5 > party.left - 4 &&
        x - width * 0.5 < party.right + 4 &&
        yPx + height * 0.5 > party.top - 2 &&
        yPx - height * 0.5 < party.bottom + 4,
    )
    const inBand = x > 18 && x < size.width - 18 && yPx > top && yPx < bottom && projected.z < 1 && !hitsParty
    if (!inBand) {
      plateSlots.delete(slotId)
      node.visible = false
      return
    }
    plateSlots.set(slotId, { id: slotId, x, y: yPx, w: width, h: height, depth: projected.z })
    let blocked = false
    for (const other of plateSlots.values()) {
      if (other.id === slotId) continue
      const overlapX = Math.abs(other.x - x) < (other.w + width) * 0.42
      const overlapY = Math.abs(other.y - yPx) < (other.h + height) * 0.55
      if (overlapX && overlapY && other.depth < projected.z) {
        blocked = true
        break
      }
    }
    node.visible = !blocked
  })

  if (!texture) return null
  const width = Math.min(2.8, Math.max(1.35, 0.42 + text.length * 0.085))
  return (
    <sprite ref={sprite} position={[x, y, 0]} scale={[width, 0.36, 1]} raycast={() => {}}>
      <spriteMaterial map={texture} transparent depthWrite={false} depthTest={false} />
    </sprite>
  )
}
