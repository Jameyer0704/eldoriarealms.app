"use client"

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from "react"
import { useHydrated } from "@/hooks/use-hydrated"
import { cn } from "@/lib/utils"
import styles from "./roleplay-input.module.css"

function supportsContentSizing() {
  return typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content")
}

function fit(field: HTMLTextAreaElement) {
  const scroll = field.scrollTop
  field.style.height = "auto"
  field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`
  field.scrollTop = scroll
}

export function RoleplayInput({
  ref,
  value,
  className,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: ComponentProps<"textarea"> & { value: string }) {
  const interactive = useHydrated()
  const field = useRef<HTMLTextAreaElement>(null)
  const composing = useRef(false)
  useImperativeHandle(ref, () => field.current!, [])

  // A recovered or prefilled draft may arrive without an input event.
  useLayoutEffect(() => {
    if (field.current && !supportsContentSizing()) fit(field.current)
  }, [value])
  useLayoutEffect(() => {
    const element = field.current
    if (!element || supportsContentSizing() || typeof ResizeObserver === "undefined") return
    let width = element.offsetWidth
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth === width) return
      width = element.offsetWidth
      fit(element)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <textarea
      {...props}
      disabled={!interactive || props.disabled}
      ref={field}
      value={value}
      rows={1}
      data-slot="input"
      className={cn(
        styles.field,
        "w-full min-w-0 rounded-md border border-input shadow-xs disabled:opacity-50",
        className,
      )}
      onCompositionStart={(event) => {
        composing.current = true
        onCompositionStart?.(event)
      }}
      onCompositionEnd={(event) => {
        composing.current = false
        onCompositionEnd?.(event)
      }}
      onKeyDown={(event) => {
        // Safari can clear isComposing just before the IME's final Enter.
        if (
          composing.current ||
          event.nativeEvent.isComposing ||
          event.nativeEvent.keyCode === 229
        ) {
          event.stopPropagation()
          return
        }
        onKeyDown?.(event)
      }}
    />
  )
}
