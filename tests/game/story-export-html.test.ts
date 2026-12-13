import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import {
  escapeHtml,
  formatStoryBookHtml,
  storyBookHtmlFilename,
} from "@/lib/game/story-export"

const ATTACK = `<script>alert("x")</script>`

describe("formatStoryBookHtml", () => {
  it("escapes every interpolated string and stays a document", () => {
    expect(escapeHtml(ATTACK)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;")
    expect(escapeHtml(`a&b`)).toBe("a&amp;b")
    expect(escapeHtml(`it's`)).toBe("it&#39;s")
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = [ATTACK]
    memory.playerNotes = "SECRET-NOTE-ZEPHYR"
    memory.turnReactions = { "11111111-1111-4111-8111-111111111111": "favorite" }
    const html = formatStoryBookHtml({
      title: ATTACK,
      memory,
      events: [
        {
          event_type: "narration",
          message: encodeNarrationMessage(ATTACK, [ATTACK]),
          created_at: "2026-01-01T00:00:00.000Z",
        },
        {
          event_type: "player_action",
          message: ATTACK,
          created_at: "2026-01-01T00:01:00.000Z",
        },
        {
          event_type: "dice_roll",
          message: "d20=19",
          created_at: "2026-01-01T00:02:00.000Z",
        },
      ],
    })
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true)
    expect(html).toContain("@media print")
    expect(html).toContain("Chapter 1")
    expect(html).toContain('class="narration"')
    expect(html).toContain('class="action"')
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/javascript:/i)
    expect(html).not.toMatch(/\son\w+=/i)
    expect(html).not.toContain("SECRET-NOTE-ZEPHYR")
    expect(html).not.toContain("11111111-1111-4111-8111-111111111111")
    expect(html).not.toContain("turnReactions")
    expect(html).not.toContain("d20=19")
    expect(html).toContain("&lt;script&gt;")
    expect(storyBookHtmlFilename("The Sunken Court!")).toBe("eldoria-the-sunken-court.html")
    expect(storyBookHtmlFilename("***")).toBe("eldoria-story.html")
  })
})

describe("html export route", () => {
  it("downloads html only for format=html and keeps markdown as the default", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/api/game/[sessionId]/export/route.ts"),
      "utf8",
    )
    expect(src).toMatch(/get\("format"\) === "html"/)
    expect(src).toMatch(/formatStoryBookHtml/)
    expect(src).toMatch(/text\/html; charset=utf-8/)
    expect(src).toMatch(/text\/markdown; charset=utf-8/)
    expect(src).toMatch(/X-Content-Type-Options/)
    expect(src).toMatch(/nosniff/)
    expect(src).toMatch(/Content-Security-Policy/)
    expect(src).toMatch(/default-src 'none'; style-src 'unsafe-inline'/)
    expect(src).toMatch(/Content-Disposition/)
    expect(src).toMatch(/attachment/)
    expect(src).toMatch(/storyBookHtmlFilename/)
    const sheet = fs.readFileSync("components/hud/character-sheet.tsx", "utf8")
    expect(sheet).toMatch(/Download story book/)
    expect(sheet).toMatch(/Download HTML Book/)
    expect(sheet).toMatch(/export\?format=html/)
    expect(sheet).toMatch(/min-h-\[44px\]/)
    expect(sheet.indexOf("Download story book")).toBeLessThan(sheet.indexOf("Download HTML Book"))
    expect(sheet.indexOf("Download HTML Book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
  })
})