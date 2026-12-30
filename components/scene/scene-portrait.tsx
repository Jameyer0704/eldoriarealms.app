"use client"

import type { ScenePortraitProps } from "@/components/scene/scene-types"
import styles from "@/components/scene/scene-portrait.module.css"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { monogramForName } from "@/components/bonds/cartoon-portrait"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

const BLINK_MS = 120
const MOOD_CROSSFADE_MS = 240

function randomBlinkDelayMs() {
  return 3500 + Math.random() * 3000
}

export function ScenePortrait({
  src,
  mood,
  blinkSrc,
  reducedMotion: reducedMotionProp,
  speaking = false,
  className,
  alt = "",
}: ScenePortraitProps) {
  const systemReduced = useReducedMotion()
  const reduced = reducedMotionProp ?? systemReduced
  const [blinking, setBlinking] = useState(false)
  const [display, setDisplay] = useState({ src, mood })
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [previous, setPrevious] = useState<{ src: string; mood: typeof mood } | null>(null)
  const displayRef = useRef(display)

  useEffect(() => {
    displayRef.current = display
  }, [display])

  useEffect(() => {
    if (src === displayRef.current.src && mood === displayRef.current.mood) return
    if (reduced) {
      setPrevious(null)
      setDisplay({ src, mood })
      return
    }
    setPrevious(displayRef.current)
    setDisplay({ src, mood })
  }, [src, mood, reduced])

  useEffect(() => {
    if (!previous) return
    const timer = window.setTimeout(() => setPrevious(null), MOOD_CROSSFADE_MS)
    return () => window.clearTimeout(timer)
  }, [previous])

  useEffect(() => {
    if (reduced || !blinkSrc) return
    let cancelled = false
    let timeout: number | undefined

    const schedule = () => {
      timeout = window.setTimeout(() => {
        if (cancelled) return
        const double = Math.random() < 0.15
        setBlinking(true)
        window.setTimeout(() => {
          setBlinking(false)
          if (double && !cancelled) {
            window.setTimeout(() => {
              if (cancelled) return
              setBlinking(true)
              window.setTimeout(() => setBlinking(false), BLINK_MS)
            }, 180)
          }
        }, BLINK_MS)
        schedule()
      }, randomBlinkDelayMs())
    }

    schedule()
    return () => {
      cancelled = true
      if (timeout) window.clearTimeout(timeout)
    }
  }, [blinkSrc, reduced, speaking])

  if (!display.src) {
    return (
      <div
        className={cn(styles.wrap, reduced && styles.reduced, className)}
        data-mood={mood}
        data-testid="scene-portrait"
      >
        <div
          className={cn(styles.frame, styles.monogram)}
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          data-testid="scene-portrait-monogram"
        >
          <span aria-hidden>{alt ? monogramForName(alt) : "?"}</span>
        </div>
      </div>
    )
  }

  if (failedSrc === display.src) {
    return (
      <div
        className={cn(styles.wrap, reduced && styles.reduced, className)}
        data-mood={mood}
        data-testid="scene-portrait"
      >
        <div
          className={cn(styles.frame, styles.monogram)}
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          data-testid="scene-portrait-monogram"
        >
          <span aria-hidden>{alt ? monogramForName(alt) : "?"}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(styles.wrap, reduced && styles.reduced, className)}
      data-mood={mood}
      data-testid="scene-portrait"
    >
      <div className={cn(styles.frame, !reduced && styles.breath)}>
        {previous ? (
          <div className={cn(styles.moodLayer, styles.moodEnter)} aria-hidden>
            <Image
              src={previous.src}
              alt=""
              fill
              sizes="112px"
              className={styles.image}
              unoptimized
              draggable={false}
            />
          </div>
        ) : null}
        <div
          className={cn(
            styles.moodLayer,
            previous ? styles.moodSettle : styles.moodVisible,
          )}
        >
          <Image
            src={display.src}
            alt={alt}
            fill
            sizes="112px"
            className={styles.image}
            unoptimized
            draggable={false}
            onError={() => setFailedSrc(display.src)}
          />
        </div>
        {blinkSrc && !reduced ? (
          <div
            className={cn(styles.blinkOverlay, blinking && styles.blinkVisible)}
            aria-hidden
          >
            <Image
              src={blinkSrc}
              alt=""
              fill
              sizes="112px"
              className={styles.image}
              unoptimized
              draggable={false}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}