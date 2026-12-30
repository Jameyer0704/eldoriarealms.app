"use client"

import { placeLabel } from "@/lib/game/place-label"
import type { FinchQuest } from "@/lib/game/glass-finch"
import { NightMarket } from "./night-market"
import { HarborReturn } from "./harbor-return"
import { ReturnVisit } from "./finch-visit"
import styles from "./glass-finch.module.css"

function GlassBird({ flown }: { flown: boolean }) {
  return (
    <svg
      className={styles.art}
      aria-hidden="true"
      viewBox="0 0 136 102"
      fill="none"
      strokeLinejoin="round"
    >
      <g stroke="#b8e0dd" opacity=".4">
        <circle cx="68" cy="49" r="40" />
        <path d="M13 49h11M112 49h11M68 2v9M68 87v11M29 29l-4-3M109 71l4 3M103 23l5-4" />
      </g>
      <g stroke="#edc98b" strokeWidth="1.4">
        <path d="M19 86l35-35 33-22 9-1 11 11-10 11q-8 32-46 16z" fill="#267381" />
        <path d="M19 86l26-30 11 10z" fill="#508f9b" />
        <path d="M72 57l14-26 8-4 14 12-12 7-11 19z" fill="#8bcec5" />
        <path d="M96 46 85 65 70 72 51 66 74 58Z" fill="#34888d" />
        <path d="M106 37l13 6-14 2Z" fill="#fae5ab" />
        <path d="M54 67 72 58 94 28M65 72l-3 6h-5M74 72l1 6h6" />
        <circle cx="97" cy="36" r="2.7" fill="#102839" />
        <g className={styles.wing}>
          <path d="M81 55 47 17 40 20 26 15 32 33 49 50 62 58z" fill="#67b5b5" />
          <path d="m26 15 40 31 15 9-32-5-17-17Z" fill="#388491" />
          <path d="M40 20 66 46 50 50M32 33l34 13" />
        </g>
        <circle cx="74" cy="58" r="7" fill="#173d4f" />
        <path d="M74 54v8m-3-5 3-3 3 3" />
        {flown && <path d="M106 13v10m-5-5h10m6 7v6m-3-3h6" />}
      </g>
    </svg>
  )
}

export function FinchPage({
  quest,
  blocked,
  draft,
  expanded,
  onReturn,
}: {
  quest: FinchQuest
  blocked: boolean
  draft: (text: string) => void
  expanded: boolean
  onReturn: () => void
}) {
  const { chosen, delivered } = quest
  return (
    <details open={expanded} className={styles.page}>
      <summary>
        <span>
          <small>{delivered ? "Complete" : chosen ? "One delivery left" : "New quest"}</small>The
          Glass Finch
        </span>
        <GlassBird flown={delivered} />
      </summary>
      <section className={styles.body} aria-label="The Glass Finch">
        {quest.homecoming && (
          <HarborReturn scene={quest.homecoming} blocked={blocked} draft={draft} />
        )}
        <strong>{placeLabel(delivered && chosen ? chosen.landmark : quest.place)}</strong>
        {!chosen ? (
          <>
            <p>{quest.opening}</p>
            <blockquote>
              “{quest.voice}” <cite>— {quest.name}</cite>
            </blockquote>
            {quest.options.map((option) => (
              <button
                key={option.id}
                disabled={blocked}
                type="button"
                data-reply={option.title}
                onClick={() => draft(option.draft)}
              >
                <small>{option.id === "town" ? "Tavia’s offer" : quest.name + "’s offer"}</small>
                <strong>{option.title}</strong>
                {option.cost}
              </button>
            ))}
          </>
        ) : (
          <>
            <strong>{chosen.title}</strong>
            <p>{chosen.result}</p>
            {!delivered && <small>{chosen.cost}</small>}
            {delivered ? (
              <>
                <p>{chosen.ending}</p>
                {quest.visit && (
                  <ReturnVisit
                    key={quest.visit.place}
                    visit={quest.visit}
                    blocked={blocked}
                    draft={draft}
                    onReturn={onReturn}
                  />
                )}
                <details key={chosen.id} className={styles.market}>
                  <summary>
                    <span>
                      <small>Side trip · No turn spent</small>Visit the night market
                    </span>
                  </summary>
                  <NightMarket
                    path={chosen.id}
                    answered={!!quest.homecoming}
                    onReturn={onReturn}
                    blocked={blocked}
                    draft={draft}
                  />
                </details>
              </>
            ) : (
              <button type="button" disabled={blocked} data-reply={chosen.next} onClick={() => draft(chosen.finish)}>
                <strong>{chosen.next}</strong>
                {chosen.finish}
              </button>
            )}
          </>
        )}
        {!delivered && (
          <small>
            {blocked
              ? "Finish the current turn or clear your draft to continue."
              : "Preview first. Send unchanged to confirm when the narrator replies. Edited turns stay free-form."}
          </small>
        )}
      </section>
    </details>
  )
}
