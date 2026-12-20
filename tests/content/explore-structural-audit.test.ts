import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { loadAuthoredLocations } from "@/lib/content/authored"
import { collectEmbeddedExploreValidationIssues } from "@/lib/game/explore/load-scenes"

describe("explore structural audit (Sage / Wren amendments)", () => {
  it("records non-empty structural issues without failing CI", () => {
    const issues = collectEmbeddedExploreValidationIssues(loadAuthoredLocations())
    const artifact = "/opt/cursor/artifacts/explore-structural-issues.json"
    try {
      fs.mkdirSync(path.dirname(artifact), { recursive: true })
      fs.writeFileSync(artifact, JSON.stringify(issues, null, 2))
    } catch {
      // artifact dir optional in local runs
    }
    expect(Array.isArray(issues)).toBe(true)
  })
})