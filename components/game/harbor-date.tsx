"use client"

import { navigateButtons } from "./command-form"
import { useId, useLayoutEffect, useRef } from "react"
import { Compass, Music } from "lucide-react"
import { harborDate, type DateDecision } from "@/lib/game/harbor-date"
import { stops } from "@/lib/game/world-view"
import { WorldScene } from "./world-scene"
import styles from "./harbor-date.module.css"

export function HarborDate({
  hero,
  look,
  ancestry,
  ally,
  decision,
  choose,
  pending,
}: {
  hero: string
  look?: string
  ancestry?: string
  ally: string
  decision?: DateDecision
  choose: (id: DateDecision) => void
  pending: boolean
}) {
  const id = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const prior = useRef(decision)
  useLayoutEffect(() => {
    if (prior.current !== decision && decision) title.current?.focus()
    prior.current = decision
  }, [decision])
  const story = harborDate(ally)
  if (!story || (decision !== undefined && decision !== "vow" && decision !== "voyage")) return null
  const outcome = decision && story.choices[decision]
  const place = outcome?.place ?? "garden"
  return (
    <section className={styles.date} aria-label="A second dance">
      <div className={styles.vignette}>
        <WorldScene
          hero={hero}
          look={look}
          ancestry={ancestry}
          companion={story.name}
          together
          place={place}
          location={stops[place]}
          item={outcome?.item ?? "Pear blossom"}
          beat={decision ?? "dance"}
        />
        <svg viewBox="0 0 720 330" className={styles.petals} aria-hidden>
          <path d="M130 67q-19-4-16 15 20 1 16-15M513 43q-3 15 16 13-2-18-16-13M416 81q10-10 18 3-11 9-18-3" />
          <path d="M267 51q7 17-8 14-6-19 8-14M569 109q-13-4-13 9 16 5 13-9M78 127q-2 14 13 13 2-15-13-13" />
          <path d="M165 143q-2 13 15 12 0-15-15-12M341 108q13-11 16 7-14 5-16-7M615 43q3 12 15 6-4-12-15-6" />
        </svg>
      </div>
      <article className={styles.page}>
        <small role="status">
          {pending ? "Saving…" : outcome ? "Promise kept" : "The second dance"} · {story.name}
        </small>
        <h1 ref={title} tabIndex={-1}>
          {outcome?.title ?? "Moon Garden"}
        </h1>
        <p>{outcome?.scene ?? story.opening}</p>
        <blockquote>{outcome?.reply ?? story.question}</blockquote>
        {outcome ? (
          <div className={styles.keepsake}>
            <strong>{outcome.item}</strong>
            {outcome.callback}
          </div>
        ) : (
          <div className={styles.choices} role="group" aria-label="Choose a promise" onKeyDown={event => navigateButtons(event)}>
            {(["vow", "voyage"] as const).map((choice) => {
              const Icon = choice === "vow" ? Music : Compass
              const option = story.choices[choice]
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={pending}
                  onClick={() => choose(choice)}
                  aria-labelledby={id + choice}
                  aria-describedby={id + choice + "-detail"}
                >
                  <Icon aria-hidden size={20} />
                  <span>
                    <b id={id + choice}>{option.label}</b>
                    <small id={id + choice + "-detail"}>{option.detail}</small>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </article>
    </section>
  )
}
