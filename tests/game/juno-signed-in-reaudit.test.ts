import { describe, expect, it } from "vitest"
import fs from "node:fs"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { StoryBeatView } from "@/components/story-text/story-beat-view"
import { campaignCardDisplayTitle, ADVENTURE_CONTINUE_LABEL } from "@/lib/game/campaign-display"

const LONG_BEAT =
  "The brass handle is cold and rough with salt corrosion. ".repeat(8).trim() +
  " Orren waits beside the lens and asks whether the bell should ring."

describe("Juno signed-in re-audit P2s", () => {
  it("keeps older story beats expanded instead of Show more clamps", () => {
    const older = renderToStaticMarkup(
      React.createElement(StoryBeatView, { narration: LONG_BEAT, isLatest: false }),
    )
    expect(older).toContain("salt corrosion")
    expect(older).not.toContain("Show more")
    expect(older).not.toContain("<details")
  })

  it("does not label narration portraits as The Story", () => {
    const panel = fs.readFileSync("components/hud/narration-panel.tsx", "utf8")
    expect(panel).not.toMatch(/The Story/)
    expect(panel).toMatch(/beatTitle/)
  })

  it("labels the iPhone walk arrows and keeps the pad inside a 390px scene", () => {
    const stage = fs.readFileSync("components/explore/explore-stage.tsx", "utf8")
    expect(stage).toMatch(/aria-label="Walk up"/)
    expect(stage).toMatch(/aria-label="Walk left"/)
    expect(stage).toMatch(/aria-label="Walk down"/)
    expect(stage).toMatch(/aria-label="Walk right"/)
    const css = fs.readFileSync("components/explore/explore.module.css", "utf8")
    expect(css).toMatch(/@media \(max-width: 390px\)[\s\S]*\.dpad/)
    const play = fs.readFileSync("components/game/play.module.css", "utf8")
    expect(play).toMatch(/narrationSheetPeek[\s\S]*worldSlot|worldSlot[\s\S]*narrationSheetPeek/)
  })

  it("titles a generic Eldoria tale with the hero and uses Continue", () => {
    expect(
      campaignCardDisplayTitle({
        name: "Eldoria",
        characterName: "Elarìel",
        scenarioLabel: "Harbor Docks",
      }),
    ).toBe("Elarìel · Harbor Docks")
    expect(ADVENTURE_CONTINUE_LABEL).toBe("Continue")
    const header = fs.readFileSync("components/game/game-header.tsx", "utf8")
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/campaignCardDisplayTitle/)
    expect(header).not.toMatch(/sessionName \|\| "Eldoria"/)
    const lobby = fs.readFileSync("components/game-lobby.tsx", "utf8")
    expect(lobby).toMatch(/Continue/)
    expect(lobby).not.toMatch(/>\s*Resume/)
  })
})
