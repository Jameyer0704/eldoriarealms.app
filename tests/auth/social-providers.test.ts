import { describe, expect, it, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  authSwitchHref,
  buildSocialAuthCallbackURL,
  buildSocialAuthErrorCallbackURL,
  guestContinueHref,
  signupSocialResumeHref,
  resolveAuthReturnFromSearchParams,
  sanitizeAuthReturnPath,
} from "@/lib/auth-return-path"
import {
  buildBetterAuthTrustedOrigins,
  getSocialProviderAvailability,
  shouldRunAffiliateAttributionForNewUser,
} from "@/lib/auth-providers"

const ENV_KEYS = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "APPLE_CLIENT_ID",
  "APPLE_CLIENT_SECRET",
  "APPLE_APP_BUNDLE_IDENTIFIER",
  "NEXT_PUBLIC_APP_URL",
  "BETTER_AUTH_URL",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
] as const

describe("social provider env detection", () => {
  const saved: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {}

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved[key] = process.env[key]
      delete process.env[key]
    }
  })

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })

  it("enables google only when both id and secret are non-empty trimmed strings", () => {
    expect(getSocialProviderAvailability()).toEqual({ google: false, apple: false })
    process.env.GOOGLE_CLIENT_ID = "  "
    process.env.GOOGLE_CLIENT_SECRET = "secret"
    expect(getSocialProviderAvailability().google).toBe(false)
    process.env.GOOGLE_CLIENT_ID = "id"
    expect(getSocialProviderAvailability().google).toBe(true)
  })

  it("enables apple only when both id and secret are set", () => {
    process.env.APPLE_CLIENT_ID = "com.eldoria.service"
    process.env.APPLE_CLIENT_SECRET = "key"
    expect(getSocialProviderAvailability()).toEqual({ google: false, apple: true })
  })

  it("includes appleid.apple.com in trusted origins when Apple is configured", () => {
    process.env.BETTER_AUTH_URL = "https://v0-dungeons-and-dragons-game-silk.vercel.app"
    expect(buildBetterAuthTrustedOrigins()).not.toContain("https://appleid.apple.com")
    process.env.APPLE_CLIENT_ID = "id"
    process.env.APPLE_CLIENT_SECRET = "secret"
    const origins = buildBetterAuthTrustedOrigins()
    expect(origins).toContain("https://appleid.apple.com")
    expect(origins).toContain("https://v0-dungeons-and-dragons-game-silk.vercel.app")
    expect(origins).toContain("https://eldoriarealms.app")
  })

  it("trusts this Vercel deployment's preview and production hosts", () => {
    process.env.VERCEL_URL = "eldoria-git-preview.vercel.app"
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "v0-dungeons-and-dragons-game-silk.vercel.app"
    const origins = buildBetterAuthTrustedOrigins()
    expect(origins).toContain("https://eldoria-git-preview.vercel.app")
    expect(origins).toContain("https://v0-dungeons-and-dragons-game-silk.vercel.app")
    expect(origins).not.toContain("https://appleid.apple.com")
  })
})

describe("sanitizeAuthReturnPath", () => {
  it("allows safe relative paths and blocks open redirects", () => {
    expect(sanitizeAuthReturnPath("/pricing")).toBe("/pricing")
    expect(sanitizeAuthReturnPath("https://evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("//evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/\\evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/\\\\evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/\t/evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/%09/evil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/%5Cevil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/%2F%2Fevil.test")).toBe("/")
    expect(sanitizeAuthReturnPath("/path?next=%2F")).toBe("/path?next=/")
    expect(sanitizeAuthReturnPath("/auth/continue")).toBe("/")
    expect(sanitizeAuthReturnPath("/auth/continue?next=/pricing")).toBe("/")
  })

  it("reads next and redirect query params", () => {
    expect(resolveAuthReturnFromSearchParams({ next: "/account" })).toBe("/account")
    expect(resolveAuthReturnFromSearchParams({ redirect: "/pricing" })).toBe("/pricing")
    expect(resolveAuthReturnFromSearchParams({ next: "//x" })).toBe("/")
  })

  it("builds the OAuth continue callback URL", () => {
    expect(buildSocialAuthCallbackURL("/")).toBe("/auth/continue?next=%2F")
    expect(buildSocialAuthCallbackURL("/pricing", { recordLegal: true })).toBe(
      "/auth/continue?next=%2Fpricing&legal=1",
    )
  })
})

describe("auth switch hrefs", () => {
  it("encodes a safe next and drops the continue loop", () => {
    expect(authSwitchHref("signup", "/game/00000000-0000-4000-8000-000000000001")).toBe(
      "/signup?next=%2Fgame%2F00000000-0000-4000-8000-000000000001",
    )
    expect(authSwitchHref("login", "//evil.test")).toBe("/login")
    expect(guestContinueHref("/game/00000000-0000-4000-8000-000000000001?x=1")).toBe(
      "/signup?next=%2Fgame%2F00000000-0000-4000-8000-000000000001%3Fx%3D1",
    )
  })
})

describe("affiliate attribution on user create", () => {
  it("runs for OAuth emails including Apple Hide My Email relays", () => {
    expect(shouldRunAffiliateAttributionForNewUser("abc@privaterelay.appleid.com")).toBe(true)
    expect(shouldRunAffiliateAttributionForNewUser("player@example.com")).toBe(true)
    expect(shouldRunAffiliateAttributionForNewUser("x@anonymous.eldoria")).toBe(false)
    expect(shouldRunAffiliateAttributionForNewUser(null)).toBe(false)
  })
})

describe("signup legal checkbox + social OAuth", () => {
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), "utf8")

  it("places the Terms checkbox above SocialSignInButtons on signup", () => {
    const form = read("components/auth/auth-form.tsx")
    const legalIdx = form.indexOf('id="legal-terms"')
    const socialIdx = form.indexOf("<SocialSignInButtons")
    expect(legalIdx).toBeGreaterThan(-1)
    expect(socialIdx).toBeGreaterThan(-1)
    expect(legalIdx).toBeLessThan(socialIdx)
    expect(form).toMatch(/legalTermsRow\(true\)/)
    expect(form).toMatch(/recordLegalOnSuccess=\{isSignup\}/)
  })

  it("blocks OAuth until legal is accepted without HTML-disabled social buttons", () => {
    const social = read("components/auth/social-sign-in-buttons.tsx")
    expect(social).toMatch(/disabledByLegal/)
    const usesHtmlDisabledForLegal = social
      .split("\n")
      .some((line) => /^\s*disabled=\{/.test(line) && line.includes("disabledByLegal"))
    expect(usesHtmlDisabledForLegal).toBe(false)
    expect(social).toMatch(/aria-disabled=\{disabledByLegal/)
    expect(social).toMatch(/if \(disabledByLegal\)/)
    expect(social).toMatch(/onRequireLegal\?\.\(\)/)
    expect(social).toMatch(/Please check the Terms & Privacy box above before continuing with Google/)
    expect(social).toMatch(/Check the Terms &amp; Privacy box above to continue with Google/)
    expect(social).toMatch(/recordLegal:\s*recordLegalOnSuccess && legalAccepted/)
    expect(buildSocialAuthCallbackURL("/pricing", { recordLegal: true })).toBe(
      "/auth/continue?next=%2Fpricing&legal=1",
    )
  })

  it("keeps login free of signup-only legal gating", () => {
    expect(read("app/login/page.tsx")).toMatch(/mode="login"/)
    const form = read("components/auth/auth-form.tsx")
    expect(form).toMatch(/recordLegalOnSuccess=\{isSignup\}/)
    expect(form).toMatch(/onRequireLegal=\{isSignup \? focusLegalTerms : undefined\}/)
  })

  it("routes first-time social users through the existing signup age step", () => {
    expect(buildSocialAuthErrorCallbackURL("/pricing", "google")).toBe(
      "/login?social=google&next=%2Fpricing",
    )
    expect(signupSocialResumeHref("/pricing", "apple")).toBe("/signup?social=apple&next=%2Fpricing")
    const login = read("app/login/page.tsx")
    expect(login).toMatch(/unable_to_create_user|SOCIAL_SIGNUP_AGE_ERROR/)
    expect(login).toMatch(/signupSocialResumeHref/)
    const signup = read("app/signup/page.tsx")
    expect(signup).toMatch(/resumeSocial/)
    const form = read("components/auth/auth-form.tsx")
    expect(form).toMatch(/resumeSocial/)
    expect(form).toMatch(/setSignupStep\("account"\)/)
    expect(read("components/auth/social-sign-in-buttons.tsx")).toMatch(/signIn\.social/)
    expect(form).toMatch(/routeNewUsersThroughSignupAge=\{!isSignup\}/)
    expect(read("lib/auth/signup-age-attestation.ts")).toMatch(
      /Complete age verification before creating an account/,
    )
  })
})

describe("auth UI copy lint", () => {
  it("keeps mature-age wording off login/signup surfaces", () => {
    const root = process.cwd()
    const rels = [
      "components/auth/auth-form.tsx",
      "components/auth/social-sign-in-buttons.tsx",
      "app/login/page.tsx",
      "app/signup/page.tsx",
      "app/auth/continue/page.tsx",
    ]
    const banned = /mature mode|nsfw|18\+|21\+|21 years/i
    for (const rel of rels) {
      const text = fs.readFileSync(path.join(root, rel), "utf8")
      expect(text, rel).not.toMatch(banned)
    }
  })
})