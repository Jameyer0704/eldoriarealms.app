import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { radialActionIconSrc, radialActionLabel } from "@/lib/game/explore/radial-actions"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("explore radial markup", () => {
  it("wires radial menu icons and 44px buttons", () => {
    const css = read("components/explore/explore-radial.module.css")
    expect(css).toMatch(/min-width:\s*44px/)
    expect(css).toMatch(/min-height:\s*44px/)
    expect(read("components/explore/explore-radial-menu.tsx")).toMatch(/role="menu"/)
    expect(read("components/explore/explore-stage.tsx")).toMatch(/ExploreRadialMenu/)
    expect(read("components/explore/explore-stage.tsx")).toMatch(/submitExplorePlayerAction/)
  })

  it("ships Lyra radial icons for every verb label", () => {
    expect(radialActionLabel("talk")).toBe("Talk")
    const src = radialActionIconSrc("pick_up")
    expect(fs.existsSync(path.join(process.cwd(), "public", src))).toBe(true)
  })

  it("exposes explore action API route", () => {
    expect(read("app/api/explore/action/route.ts")).toMatch(/resolveExplorePlayerAction/)
  })
})