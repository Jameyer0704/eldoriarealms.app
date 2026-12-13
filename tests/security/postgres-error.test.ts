import { describe, expect, it } from "vitest"
import { postgresErrorCode } from "@/lib/security/postgres-error"

describe("postgresErrorCode", () => {
  it("reads code on the error", () => {
    expect(postgresErrorCode({ code: "42703" })).toBe("42703")
  })

  it("walks cause chain", () => {
    expect(postgresErrorCode({ cause: { code: "23503" } })).toBe("23503")
  })

  it("returns null for plain Error", () => {
    expect(postgresErrorCode(new Error("nope"))).toBeNull()
  })
})