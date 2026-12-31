"use client"

import { useEffect, useRef } from "react"
import styles from "./scene-stage.module.css"

type Drop = { x: number; y: number; len: number; speed: number; drift: number }

export function RainCanvas({
  active,
  paused,
}: {
  active: boolean
  paused: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active || paused) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    let frame = 0
    let running = true
    const drops: Drop[] = []
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const seed = () => {
      drops.length = 0
      const rect = canvas.getBoundingClientRect()
      const count = Math.round(Math.min(70, Math.max(28, rect.width / 14)))
      for (let i = 0; i < count; i += 1) {
        drops.push({
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          len: 8 + Math.random() * 14,
          speed: 7 + Math.random() * 9,
          drift: 1.1 + Math.random() * 1.4,
        })
      }
    }

    resize()
    seed()

    const tick = () => {
      if (!running) return
      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      ctx.strokeStyle = "rgba(214, 226, 240, 0.38)"
      ctx.lineWidth = 1.1
      ctx.beginPath()
      for (const drop of drops) {
        ctx.moveTo(drop.x, drop.y)
        ctx.lineTo(drop.x + drop.drift, drop.y + drop.len)
        drop.y += drop.speed
        drop.x += drop.drift * 0.35
        if (drop.y > rect.height) {
          drop.y = -drop.len
          drop.x = Math.random() * rect.width
        }
      }
      ctx.stroke()
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    const observer = new ResizeObserver(() => {
      resize()
      seed()
    })
    observer.observe(canvas)

    return () => {
      running = false
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [active, paused])

  if (!active) return null
  return <canvas ref={canvasRef} className={styles.rainCanvas} aria-hidden />
}
