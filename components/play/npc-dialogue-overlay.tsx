"use client"

import { useEffect, useState } from "react"
import { resolveStagePortrait } from "@/lib/art/stage-portraits"
import { playerDialogueText } from "@/lib/world2d/npc/player-dialogue"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import { npcDefinitionById, npcDefinitionByName } from "@/lib/world/npc-cast"
import styles from "./play.module.css"

function portraitFor(context: NpcTalkContext): string | null {
  const slug = context.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  const idSlug = (context.npc_id || "").replaceAll("_", "-")
  return (
    resolveStagePortrait(context.npc_id || context.name, "neutral", context.name).src ??
    resolveStagePortrait(context.name, "neutral", context.name).src ??
    resolveStagePortrait(slug, "neutral", context.name).src ??
    resolveStagePortrait(idSlug, "neutral", context.name).src ??
    (slug ? `/images/eldoria/cartoon/explore/sprites/npc-${slug}-idle-down.webp` : null)
  )
}

export function NpcDialogueOverlay({
  context,
  body,
  onClose,
}: {
  context: NpcTalkContext
  body?: string
  onClose: () => void
}) {
  const portraitSrc = portraitFor(context)
  const paintedFallback = `/images/eldoria/portraits/portrait-${(context.name || "hero")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-neutral.webp`
  const [portraitSrcLive, setPortraitSrcLive] = useState(portraitSrc)
  const [portraitFailed, setPortraitFailed] = useState(false)
  useEffect(() => {
    setPortraitSrcLive(portraitSrc)
    setPortraitFailed(false)
  }, [portraitSrc])
  const spoken =
    playerDialogueText(body, context) ?? playerDialogueText(context.authoredGreeting?.text, context)
  const known = npcDefinitionById(context.npc_id || "") ?? npcDefinitionByName(context.name)
  const line =
    spoken ??
    (known
      ? `Turns toward you. "You found me. What do you need?"`
      : `Waits for you to speak.`)
  return (
    <section className={styles.dialogue} data-testid="npc-dialogue-overlay" aria-label={`${context.name} dialogue`}>
      {portraitSrcLive && !portraitFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={portraitSrcLive}
          alt=""
          onError={() => {
            if (portraitSrcLive !== paintedFallback) setPortraitSrcLive(paintedFallback)
            else setPortraitFailed(true)
          }}
        />
      ) : (
        <span className={styles.dialogueFallback} aria-hidden>
          {context.name.slice(0, 1)}
        </span>
      )}
      <div className={styles.dialogueCopy}>
        <h3>{context.name}</h3>
        <p>{line}</p>
      </div>
      <button type="button" className={styles.closeTalk} onClick={onClose}>
        Close
      </button>
    </section>
  )
}
