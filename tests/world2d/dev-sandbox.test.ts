import { readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { isWorld2dDevSandboxEnabled } from "@/lib/world2d/dev-sandbox"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))

vi.mock("@/components/world2d/world2d-dev-sandbox", () => ({
  World2dDevSandbox: () => null,
}))

const pageSource = readFileSync(path.join(process.cwd(), "app/dev/world2d/page.tsx"), "utf8")
const sandboxSource = readFileSync(
  path.join(process.cwd(), "components/world2d/world2d-dev-sandbox.tsx"),
  "utf8",
)

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("world2d dev sandbox gate", () => {
  it("opens only in development with ELDORIA_DEV_SANDBOX=1", () => {
    expect(isWorld2dDevSandboxEnabled({ NODE_ENV: "development", ELDORIA_DEV_SANDBOX: "1" })).toBe(true)
    expect(isWorld2dDevSandboxEnabled({ NODE_ENV: "development" })).toBe(false)
    expect(isWorld2dDevSandboxEnabled({ NODE_ENV: "development", ELDORIA_DEV_SANDBOX: "0" })).toBe(false)
    expect(isWorld2dDevSandboxEnabled({ NODE_ENV: "production", ELDORIA_DEV_SANDBOX: "1" })).toBe(false)
    expect(isWorld2dDevSandboxEnabled({ NODE_ENV: "test", ELDORIA_DEV_SANDBOX: "1" })).toBe(false)
  })

  it("404s the sandbox page in production even when the flag is set", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ELDORIA_DEV_SANDBOX", "1")
    const { default: DevWorld2dPage } = await import("@/app/dev/world2d/page")
    await expect(
      DevWorld2dPage({ searchParams: Promise.resolve({ location: "rivervale", seed: "7" }) }),
    ).rejects.toThrow("NOT_FOUND")
  })

  it("404s the sandbox page in development when the flag is missing", async () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("ELDORIA_DEV_SANDBOX", "")
    const { default: DevWorld2dPage } = await import("@/app/dev/world2d/page")
    await expect(
      DevWorld2dPage({ searchParams: Promise.resolve({ location: "rivervale", seed: "7" }) }),
    ).rejects.toThrow("NOT_FOUND")
  })

  it("keeps the sandbox free of auth, consent, guest, Mature, and DB imports", () => {
    expect(pageSource).toContain("isWorld2dDevSandboxEnabled")
    expect(pageSource).toContain("notFound()")
    for (const source of [pageSource, sandboxSource]) {
      expect(source).not.toContain("GUEST_TURN_CAP")
      expect(source).not.toContain("CONSENT_IP_SALT")
      expect(source).not.toContain("BETTER_AUTH_SECRET")
      expect(source).not.toContain("DATABASE_URL")
      expect(source).not.toContain("lib/mature")
      expect(source).not.toContain("lib/db")
      expect(source).not.toContain("lib/auth")
      expect(source).not.toContain("guest-legal")
      expect(source).not.toContain("persistWorld2dPosition")
    }
    expect(sandboxSource).toContain("persistProgress={false}")
    expect(sandboxSource).toContain("allowMature={false}")
  })
})
