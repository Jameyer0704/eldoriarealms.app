"use client"

export function JumpToLatestPill({ visible, onJump }: { visible: boolean; onJump: () => void }) {
  if (!visible) return null
  return (
    <button
      type="button"
      onClick={onJump}
      className="absolute bottom-3 left-1/2 z-10 min-h-11 max-w-[calc(100%-1.5rem)] -translate-x-1/2 truncate rounded-full border border-primary/40 bg-card/95 px-4 text-sm font-medium text-primary shadow-md"
    >
      Jump to latest
    </button>
  )
}