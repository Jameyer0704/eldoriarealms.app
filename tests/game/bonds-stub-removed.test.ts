import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("bonds stub removed", () => {
  it("does not ship bonds-stub.ts", () => {
    expect(fs.existsSync(path.join(process.cwd(), "lib/game/bonds-stub.ts"))).toBe(false)
  })

  it("gift-flow imports real bonds module", () => {
    expect(read("lib/game/gift-flow.ts")).toMatch(/@\/lib\/game\/bonds"/)
    expect(read("lib/game/gift-flow.ts")).not.toMatch(/bonds-stub/)
  })
})