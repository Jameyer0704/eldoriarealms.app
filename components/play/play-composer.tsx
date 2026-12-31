"use client"

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import type { StoryLock } from "@/components/story/types"
import {
  COMPOSER_DRAFT_DEBOUNCE_MS,
  saveComposerDraft,
} from "@/lib/game/composer-draft"
import styles from "@/components/composer/composer.module.css"

function draftStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    return null
  }
}

export function PlayComposer({
  onSend,
  disabled = false,
  busy = false,
  lock = null,
  seed = "",
  sessionId,
  placeholder = "What do you do?",
}: {
  onSend: (text: string) => void | Promise<void>
  disabled?: boolean
  busy?: boolean
  lock?: StoryLock | null
  seed?: string
  sessionId?: string
  placeholder?: string
}) {
  const inputId = useId()
  const lockId = useId()
  const [value, setValue] = useState(seed)
  const inFlight = useRef(false)
  const composing = useRef(false)
  const locked = Boolean(lock?.message)
  const blocked = disabled || busy || locked
  const state = locked ? "locked" : busy ? "busy" : disabled ? "disabled" : "idle"

  useEffect(() => {
    if (seed) setValue(seed)
  }, [seed])

  useEffect(() => {
    if (!sessionId) return
    const handle = window.setTimeout(() => {
      saveComposerDraft(draftStorage(), sessionId, value)
    }, COMPOSER_DRAFT_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [sessionId, value])

  async function submit() {
    if (blocked || inFlight.current) return
    const text = value.trim()
    if (!text) return
    inFlight.current = true
    setValue("")
    try {
      await onSend(text)
    } finally {
      inFlight.current = false
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit()
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <form
      className={styles.composer}
      data-testid="story-composer"
      data-state={state}
      onSubmit={onSubmit}
      aria-busy={busy || undefined}
    >
      {locked ? (
        <p id={lockId} className={styles.lockMessage} data-testid="story-composer-lock" role="status">
          {lock?.message}
        </p>
      ) : null}
      <div className={styles.row} data-testid="story-composer-row">
        <label className={styles.srOnly} htmlFor={inputId}>
          Your action
        </label>
        <input
          id={inputId}
          className={styles.input}
          data-testid="story-composer-input"
          type="text"
          name="action"
          autoComplete="off"
          enterKeyHint="send"
          placeholder={locked ? "This action is closed for now" : placeholder}
          value={value}
          disabled={blocked}
          aria-describedby={locked ? lockId : undefined}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          onCompositionStart={() => {
            composing.current = true
          }}
          onCompositionEnd={() => {
            composing.current = false
          }}
        />
        <button
          className={styles.send}
          data-testid="story-composer-send"
          type="submit"
          disabled={blocked || value.trim().length === 0}
          aria-label="Send"
        >
          Send
        </button>
      </div>
    </form>
  )
}
