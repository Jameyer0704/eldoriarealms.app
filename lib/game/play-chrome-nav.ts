export type PlayChromeNavTarget = "map" | "quests"

type PlayChromeNavHandler = (target: PlayChromeNavTarget) => void

let mobileDockHandler: PlayChromeNavHandler | null = null

/** Mobile play dock registers one-click map / quests handling. */
export function registerPlayChromeMobileNav(handler: PlayChromeNavHandler | null): void {
  mobileDockHandler = handler
}

export function openPlayChromeNav(target: PlayChromeNavTarget): void {
  const mobile =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 767px)").matches
  if (mobile && mobileDockHandler) {
    mobileDockHandler(target)
    return
  }
  if (target === "map") fallbackOpenMap()
  else fallbackOpenQuests()
}

function clickButton(matcher: (button: HTMLButtonElement) => boolean): boolean {
  const buttons = document.querySelectorAll<HTMLButtonElement>("button")
  for (const button of buttons) {
    if (matcher(button)) {
      button.click()
      return true
    }
  }
  return false
}

function expandComposerKit(): void {
  const tray = document.getElementById("move-options")
  if (tray && tray.hidden) {
    clickButton((b) => b.getAttribute("aria-controls") === "move-options")
  }
}

function scrollToQuests(): void {
  window.setTimeout(() => {
    document.getElementById("journal-quests")?.scrollIntoView({ block: "start", behavior: "smooth" })
  }, 220)
}

/** Desktop / fallback: opens the world map surface without game-board imports. */
export function fallbackOpenMap(): void {
  if (clickButton((b) => b.getAttribute("aria-label") === "Open Map")) return

  expandComposerKit()
  window.setTimeout(() => {
    clickButton((b) => /world map|travel log/i.test(b.textContent ?? ""))
  }, 0)
}

/** Desktop / fallback: surface quest sheet in one interaction when possible. */
export function fallbackOpenQuests(): void {
  if (
    clickButton(
      (b) =>
        b.closest('[data-testid="play-bottom-dock"]') !== null &&
        /\b(Quests|Journal)\b/.test(b.textContent ?? ""),
    )
  ) {
    scrollToQuests()
    return
  }

  if (clickButton((b) => b.getAttribute("aria-label") === "Open sidebar")) {
    scrollToQuests()
    return
  }

  expandComposerKit()
  scrollToQuests()
}