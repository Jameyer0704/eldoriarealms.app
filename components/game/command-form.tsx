"use client"

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { choiceIndex, commandText, type CommandHandler } from "@/lib/game/action-commands"
import styles from "./command-form.module.css"

function isExposed(element: HTMLElement) {
  return !element.closest("[hidden], [inert], details:not([open])")
}

/** Native buttons keep Enter/Space and Tab. Arrows stay inside the current control group. */
export function navigateButtons(
  event: KeyboardEvent<HTMLElement>,
  selector = "button:not(:disabled)",
) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.nativeEvent.isComposing
  )
    return
  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>(selector),
  ).filter(isExposed)
  const index = items.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  let next: number
  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      next = (index + 1) % items.length
      break
    case "ArrowLeft":
    case "ArrowUp":
      next = (index + items.length - 1) % items.length
      break
    case "Home":
      next = 0
      break
    case "End":
      next = items.length - 1
      break
    default:
      return
  }
  event.preventDefault()
  event.stopPropagation()
  items[next]?.focus()
}

/** A local command line for standalone scenes and sheets that cover the board composer. */
export function CommandForm({
  label,
  hint,
  disabled,
  run,
}: CommandHandler & {
  label: string
  hint: string
  disabled?: boolean
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  return (
    <form
      className={styles.commands}
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        const field = input.current
        if (disabled || !field || !field.value.trim()) return
        const result = run(field.value)
        if (result === true) {
          field.value = ""
          setError("")
        } else {
          setError(result || "That command isn’t available here. Try one of the actions shown.")
          field.focus()
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <span id={id + "-hint"}>{hint}</span>
      <input
        id={id}
        ref={input}
        disabled={disabled}
        autoComplete="off"
        enterKeyHint="go"
        aria-describedby={id + "-hint"}
        aria-invalid={!!error}
        onInput={() => setError("")}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing && event.key === "Enter") event.preventDefault()
        }}
      />
      <button type="submit" disabled={disabled}>
        Go
      </button>
      {error && <span role="alert">{error}</span>}
    </form>
  )
}

/** Only explicitly marked, disclosed replies can be selected. The native button
 * retains its disabled state and its own preview, selection or draft behavior. */
export function ReplyControls({
  children,
  label = "Reply command",
  disabled,
  active = true,
}: {
  children: ReactNode
  label?: string
  disabled?: boolean
  active?: boolean
}) {
  const group = useRef<HTMLDivElement>(null)
  if (!active) return children
  const selector = "button[data-reply]"
  function run(text: string) {
    const command = commandText(text)
    // A closed disclosure exposes only its summary. It does not change
    // choice numbering until the player explicitly opens it.
    const summaries = Array.from(
      group.current!.querySelectorAll<HTMLElement>("details > summary"),
    ).filter((el) => {
      const container = el.parentElement?.parentElement
      return container && isExposed(container) && commandText(el.textContent ?? "") === command
    })
    if (summaries.length === 1) {
      summaries[0]!.focus()
      summaries[0]!.click()
      return true
    }
    const buttons = Array.from(group.current!.querySelectorAll<HTMLButtonElement>(selector)).filter(
      isExposed,
    )
    const index = choiceIndex(
      text,
      buttons.map((b) => b.dataset.reply || b.textContent || ""),
    )
    const selected = buttons[index]
    if (!selected || selected.disabled || selected.getAttribute("aria-disabled") === "true")
      return false
    selected.focus()
    selected.click()
    return true
  }
  return (
    <div
      ref={group}
      onKeyDown={(event) => navigateButtons(event, selector + ":enabled:not([role=tab])")}
    >
      <CommandForm
        label={label}
        hint="Type a visible option’s label or its number in reading order."
        disabled={disabled}
        run={run}
      />
      {children}
    </div>
  )
}
