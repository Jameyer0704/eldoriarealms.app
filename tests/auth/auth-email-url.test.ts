import { afterEach, describe, expect, it, vi } from "vitest"
import fs from "node:fs"
import {
  absolutizeAuthEmailCallbackUrl,
  betterAuthResetPasswordRedirectTarget,
  configuredAppBaseUrl,
  configuredPublicAppOrigin,
  rewriteAuthEmailActionUrl,
} from "@/lib/auth/auth-email-url"

describe("auth email action URLs", () => {
  const env = { ...process.env }

  afterEach(() => {
    process.env = { ...env }
    vi.unstubAllEnvs()
  })

  it("defaults to the public apex when env URLs are unset", () => {
    vi.stubEnv("BETTER_AUTH_URL", "")
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "")
    expect(configuredPublicAppOrigin()).toBe("https://eldoriarealms.app")
    expect(configuredAppBaseUrl()).toBe("https://eldoriarealms.app")
  })

  it("maps the unrelated eldoria.app host to the public apex", () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://eldoria.app/")
    expect(configuredPublicAppOrigin()).toBe("https://eldoriarealms.app")
  })

  it("prefers BETTER_AUTH_URL then NEXT_PUBLIC_APP_URL", () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://eldoriarealms.app/")
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.test")
    expect(configuredPublicAppOrigin()).toBe("https://eldoriarealms.app")
    vi.stubEnv("BETTER_AUTH_URL", "")
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://staging.eldoriarealms.app")
    expect(configuredPublicAppOrigin()).toBe("https://staging.eldoriarealms.app")
  })

  it("rewrites silk deployment links and absolutizes callbackURL in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("BETTER_AUTH_URL", "https://v0-dungeons-and-dragons-game-silk.vercel.app/")
    const before =
      "https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/reset-password/abc?callbackURL=%2Freset-password"
    const after = rewriteAuthEmailActionUrl(before)
    expect(after).toBe(
      "https://eldoriarealms.app/api/auth/reset-password/abc?callbackURL=https%3A%2F%2Feldoriarealms.app%2Freset-password",
    )
    const silkBase = "https://v0-dungeons-and-dragons-game-silk.vercel.app"
    expect(
      betterAuthResetPasswordRedirectTarget("/reset-password", silkBase, { token: "abc" }),
    ).toBe("https://v0-dungeons-and-dragons-game-silk.vercel.app/reset-password?token=abc")
    const absoluteCallback = new URL(after).searchParams.get("callbackURL")!
    expect(
      betterAuthResetPasswordRedirectTarget(absoluteCallback, silkBase, { token: "abc" }),
    ).toBe("https://eldoriarealms.app/reset-password?token=abc")
  })

  it("absolutizes verification email callbackURLs on the public origin", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("BETTER_AUTH_URL", "https://v0-dungeons-and-dragons-game-silk.vercel.app")
    const before =
      "https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/verify-email?token=jwt&callbackURL=%2F"
    expect(rewriteAuthEmailActionUrl(before)).toBe(
      "https://eldoriarealms.app/api/auth/verify-email?token=jwt&callbackURL=https%3A%2F%2Feldoriarealms.app%2F",
    )
    expect(absolutizeAuthEmailCallbackUrl("/account")).toBe("https://eldoriarealms.app/account")
  })

  it("leaves links unchanged outside production", () => {
    vi.stubEnv("NODE_ENV", "development")
    const raw = "https://v0-dungeons-and-dragons-game-silk.vercel.app/api/auth/verify?token=1"
    expect(rewriteAuthEmailActionUrl(raw)).toBe(raw)
  })

  it("auth-server wires email rewrites without the silk fallback", () => {
    const authServer = fs.readFileSync("lib/auth-server.ts", "utf8")
    expect(authServer).toMatch(/rewriteAuthEmailActionUrl\(url\)/)
    expect(authServer).not.toMatch(/v0-dungeons-and-dragons-game-silk\.vercel\.app/)
    expect(authServer).toMatch(/configuredAppBaseUrl\(\)/)
  })
})