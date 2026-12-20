"use client"

import { InteractPromptChip } from "@/components/world2d/interact-prompt-chip"
import { MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"
import type { PromptVerb } from "@/lib/world2d/interact/objects"

export type InteractPromptProps = {
  visible: boolean
  verb: PromptVerb
  mobile?: boolean
  markerSrc?: string
  questMarkerSrc?: string | null
  lockedMarkerSrc?: string | null
  disabled?: boolean
  onTrigger?: () => void
  overlayBottomPx?: number
}

/** Desktop floating E, or a tappable mobile chip. Hidden when nothing is in range. */
export function InteractPrompt({
  visible,
  verb,
  mobile = false,
  markerSrc = "/world/markers/talk-bubble.png",
  questMarkerSrc,
  lockedMarkerSrc,
  disabled = false,
  onTrigger,
  overlayBottomPx,
}: InteractPromptProps) {
  if (!visible) return null

  if (mobile) {
    return (
      <InteractPromptChip
        verb={verb}
        markerSrc={lockedMarkerSrc ?? markerSrc}
        questMarkerSrc={questMarkerSrc}
        disabled={disabled}
        onTrigger={onTrigger}
        overlayBottomPx={overlayBottomPx}
      />
    )
  }

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-4 z-20 flex -translate-x-1/2 flex-col items-center gap-1"
      data-testid="interact-prompt-desktop"
    >
      {questMarkerSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={questMarkerSrc} alt="" width={24} height={24} />
      ) : null}
      {lockedMarkerSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lockedMarkerSrc} alt="" width={32} height={32} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={markerSrc} alt="" width={32} height={32} />
      )}
      <span
        className="rounded bg-[#1a1410]/90 px-2 py-0.5 text-sm font-semibold text-[#ffe7b8] shadow"
        style={{ minHeight: MIN_UI_TAP_TARGET_CSS_PX / 2 }}
      >
        E
      </span>
    </div>
  )
}
