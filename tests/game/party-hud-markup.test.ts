import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

const root = path.join(__dirname, "..", "..")

function read(rel: string): string {
  return readFileSync(path.join(root, rel), "utf8")
}

describe("party hud mobile markup", () => {
  const touchTargets = [
    "components/waiting-room.tsx",
    "components/hud/party-panel.tsx",
    "app/join/[sessionId]/client.tsx",
  ]

  for (const rel of touchTargets) {
    it(`${rel} uses 44px targets and avoids horizontal scroll`, () => {
      const text = read(rel)
      expect(text).toMatch(/min-h-11|min-h-\[44px\]/)
      expect(text).toMatch(/overflow-x-hidden/)
    })
  }

  it("waiting room and party panel support Web Share", () => {
    expect(read("components/waiting-room.tsx")).toMatch(/navigator\.share/)
    expect(read("components/hud/party-panel.tsx")).toMatch(/navigator\.share/)
  })

  it("public party surfaces stay PG-13 in copy", () => {
    for (const rel of touchTargets) {
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })
})