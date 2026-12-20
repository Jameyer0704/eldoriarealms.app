import { describe, expect, it, afterEach } from "vitest"
import { DEFAULT_PUBLIC_ORIGIN, siteOriginFromEnv } from "@/lib/seo/default-origin"
import { configuredPublicAppOrigin } from "@/lib/auth/auth-email-url"

describe("public site origin", () => {
  const savedAuth = process.env.BETTER_AUTH_URL
  const savedPublic = process.env.NEXT_PUBLIC_APP_URL

  afterEach(() => {
    if (savedAuth === undefined) delete process.env.BETTER_AUTH_URL
    else process.env.BETTER_AUTH_URL = savedAuth
    if (savedPublic === undefined) delete process.env.NEXT_PUBLIC_APP_URL
    else process.env.NEXT_PUBLIC_APP_URL = savedPublic
  })

  it("defaults to eldoriarealms.app when BETTER_AUTH_URL is unset", () => {
    delete process.env.BETTER_AUTH_URL
    expect(siteOriginFromEnv()).toBe(DEFAULT_PUBLIC_ORIGIN)
    expect(configuredPublicAppOrigin()).toBe(DEFAULT_PUBLIC_ORIGIN)
  })

  it("never uses the unrelated eldoria.app hostname", () => {
    process.env.BETTER_AUTH_URL = "https://eldoria.app/"
    expect(siteOriginFromEnv()).toBe(DEFAULT_PUBLIC_ORIGIN)
    expect(configuredPublicAppOrigin()).toBe(DEFAULT_PUBLIC_ORIGIN)
  })

  it("normalizes the production hostname to the public apex", () => {
    process.env.BETTER_AUTH_URL = "https://eldoriarealms.app/"
    expect(siteOriginFromEnv()).toBe(DEFAULT_PUBLIC_ORIGIN)
  })
})