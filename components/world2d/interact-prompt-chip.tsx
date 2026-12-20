"use client"

import { MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"
import type { PromptVerb } from "@/lib/world2d/interact/objects"

export type InteractPromptChipProps = {
  verb: PromptVerb
  markerSrc?: string
  questMarkerSrc?: string | null
  disabled?: boolean
  onTrigger?: () => void
}

/** Mobile interact chip: Talk / Open / Read / Enter, at least 44px, using marker art. */
export function InteractPromptChip({
  verb,
  markerSrc = "/world/markers/inspect-day.png",
  questMarkerSrc,
  disabled = false,
  onTrigger,
}: InteractPromptChipProps) {
  return (
    <button
      type="button"
      data-testid="interact-prompt-chip"
      disabled={disabled}
      onClick={() => onTrigger?.()}
      className="absolute bottom-4 right-4 z-20 flex items-center gap-2 rounded-full border border-[#c68a45] bg-[#161e2c]/95 px-3 text-sm font-medium text-[#f6ecdc] shadow-lg"
      style={{ minHeight: MIN_UI_TAP_TARGET_CSS_PX, minWidth: MIN_UI_TAP_TARGET_CSS_PX }}
    >
      {questMarkerSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={questMarkerSrc} alt="" width={22} height={22} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={markerSrc} alt="" width={22} height={22} />
      )}
      <span>{verb}</span>
    </button>
  )
}
