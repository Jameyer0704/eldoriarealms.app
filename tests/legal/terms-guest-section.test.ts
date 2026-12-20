import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("terms guest section", () => {
  it("includes guest play language and version bump", () => {
    const src = fs.readFileSync("lib/legal/source/terms-eldoria.md", "utf8")
    expect(src).toMatch(/2026-12-19-v0\.4/)
    expect(src).toMatch(/Guests must confirm they are 13 or older before playing/)
    expect(src).toMatch(/hashed IP address/)
    expect(src).toMatch(
      /Free play: guests get 4 turns in total, and signed-in free accounts get 12 turns each day\. Paid plans refill every calendar month\./,
    )
    expect(src).not.toMatch(/Free play: 12 turns each day/)
  })
})