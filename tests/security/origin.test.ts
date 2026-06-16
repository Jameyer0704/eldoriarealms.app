import { describe, it, expect } from "vitest"
import { isSameOrigin } from "@/lib/security/origin"

function req(headers: Record<string, string>): Request {
  return new Request("https://game.example.com/api/dm", { method: "POST", headers })
}

describe("isSameOrigin", () => {
  it("accepts a matching Origin and Host", () => {
    expect(isSameOrigin(req({ origin: "https://game.example.com", host: "game.example.com" }))).toBe(true)
  })

  it("rejects a cross-site Origin", () => {
    expect(isSameOrigin(req({ origin: "https://evil.example.net", host: "game.example.com" }))).toBe(false)
  })

  it("prefers x-forwarded-host behind the Vercel proxy", () => {
    expect(
      isSameOrigin(
        req({
          origin: "https://game.example.com",
          host: "internal-lb",
          "x-forwarded-host": "game.example.com",
        }),
      ),
    ).toBe(true)
  })

  it("allows requests without an Origin header (non-browser clients)", () => {
    expect(isSameOrigin(req({ host: "game.example.com" }))).toBe(true)
  })

  it("rejects a malformed Origin", () => {
    expect(isSameOrigin(req({ origin: "not a url", host: "game.example.com" }))).toBe(false)
  })

  it("compares host including port", () => {
    expect(isSameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true)
    expect(isSameOrigin(req({ origin: "http://localhost:4000", host: "localhost:3000" }))).toBe(false)
  })
})
