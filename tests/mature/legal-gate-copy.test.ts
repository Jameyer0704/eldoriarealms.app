import { describe, expect, it } from "vitest"
import fs from "node:fs"

const terms = fs.readFileSync("lib/legal/source/terms-eldoria.md", "utf8")
const policy = fs.readFileSync("app/content-policy/page.tsx", "utf8")

describe("legal gate published copy", () => {
  it("terms section 2 includes the mature mode paragraph", () => {
    expect(terms).toMatch(/2026-12-19-v0\.4/)
    expect(terms).toMatch(/never to guests/)
    expect(terms).toMatch(/explicit sexual content is delivered as text only/)
    expect(terms).toMatch(/21 or older and clearly an adult/)
  })

  it("content policy includes mature, prohibited, and moderation blocks", () => {
    expect(policy).toMatch(/Mature Mode is for signed-in adults 18 or older/)
    expect(policy).toMatch(/Prohibited/)
    expect(policy).toMatch(/Moderation and records/)
    expect(policy).toMatch(/action\s+hash/)
    expect(policy).toMatch(/one-way fingerprint/)
    expect(policy).not.toMatch(/5 years/)
    expect(policy).not.toMatch(/prompt, model, moderation result/)
  })
})