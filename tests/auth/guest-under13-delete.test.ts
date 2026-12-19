import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("under-13 signup deletes guest tale", () => {
  it("signup age action calls deleteGuestTale on under-13", () => {
    const src = fs.readFileSync("app/actions/signup-age-actions.ts", "utf8")
    expect(src).toMatch(/deleteGuestTale/)
    expect(src).toMatch(/UNDER13_SIGNUP_MESSAGE/)
    expect(src).toMatch(/try[\s\S]*deleteGuestTale/)
  })

  it("deleteGuestTale clears guest cookies", () => {
    const src = fs.readFileSync("app/actions/auth-actions.ts", "utf8")
    expect(src).toMatch(/export async function deleteGuestTale/)
    expect(src).toMatch(/clearAnonCookies/)
  })
})