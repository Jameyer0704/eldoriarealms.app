"use client"

import { ReplyControls } from "@/components/game/command-form"

import { useState, type Ref } from "react"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import styles from "./quay-interlude.module.css"

type QuayQuestion = "ferry" | "register"

/** A fully replayable, read-only encounter derived from the opening choice. */
export function quayAccount(save: TideSave, question: QuayQuestion) {
  const crossed = save.moves[0] === "ferry"
  const { proof } = tideView(save)
  if (question === "ferry") {
    return crossed
      ? "Mara counted twelve empty berths after Ysra’s crossing. “I rang once for each. Halfway through, someone across the water started ringing back.”"
      : "Mara remembers twelve passengers waiting beneath the customs lamps while Orren copied the seals. “They asked me to ring the hour twice. Once for them and once for whoever’s waiting across the water.”"
  }
  return crossed
    ? proof
      ? "“Here. I found this corner under the ferry cleat.” Mara fits it to your copy. A line of tiny waves runs unbroken beneath all twelve names."
      : "“I found a scrap under the ferry cleat. Hold it up.” Light passes through the paper. Only the minister’s signature casts a shadow."
    : proof
      ? "Mara holds a fleck of red sealing wax over the twelve recovered names. “See that notch? Every seal Orren copied has the same flaw.”"
      : "Mara crumbles a fleck of red sealing wax between her fingers. “I can swear I saw him stamp the page. I can’t swear whose names were on it.”"
}

export function QuayInterlude({ save, summaryRef }: { save: TideSave; summaryRef?: Ref<HTMLElement> }) {
  const [answer, setAnswer] = useState<QuayQuestion>()

  return (
    <section className={styles.encounter} aria-label="Optional Harbor Docks encounter">
      <details className={styles.details}>
        <summary ref={summaryRef}>A note beneath the quay bell</summary>
        <svg
          className={styles.illustration}
          viewBox="0 0 320 112"
          role="img"
          aria-labelledby="quay-art-title"
        >
          <title id="quay-art-title">Lanterns beneath the old quay bell</title>
          <path className={styles.sky} d="M0 0h320v112H0z" />
          <path className={styles.water} d="M0 72q40-12 80 0t80 0 80 0 80 0v40H0z" />
          <path
            className={styles.pier}
            d="M18 46h284v13H18zM42 59v38h8V59m62 0v38h8V59m62 0v38h8V59m62 0v38h8V59m42 0v38h8V59"
          />
          <path className={styles.rope} d="M160 0v18" />
          <path className={styles.bell} d="M145 28q0-15 15-15t15 15l8 15h-46zM154 47q6 8 12 0" />
          <circle className={styles.light} cx="160" cy="35" r="4" />
          <path className={styles.glow} d="M151 39 136 53h48l-15-14z" />
        </svg>
        <div className={styles.body}>
          <h2>Bellkeeper’s Walk</h2>
          <p>
            Mara Pell, 42, unpins a damp note from the beam. “Twenty years tending this bell and
            I’ve never had to write a name twice. Until tonight.”
          </p>
          <ReplyControls label="Ask Mara">
            <div className={styles.actions} role="group" aria-label="Ask Mara about the quay">
              <button
                type="button" data-reply=""
                aria-pressed={answer === "ferry"}
                onClick={() => setAnswer("ferry")}
              >
                Ask Mara about the ferry
              </button>
              <button
                type="button" data-reply=""
                aria-pressed={answer === "register"}
                onClick={() => setAnswer("register")}
              >
                Ask Mara about the register
              </button>
            </div>
            <div role="status" aria-live="polite">
              {answer && <p className={styles.answer}>{quayAccount(save, answer)}</p>}
            </div>
            {answer && (
              <button
                type="button" data-reply=""
                className={styles.replay}
                onClick={() => setAnswer(answer === "ferry" ? "register" : "ferry")}
              >
                Read the other account
              </button>
            )}
          </ReplyControls>
        </div>
      </details>
    </section>
  )
}
