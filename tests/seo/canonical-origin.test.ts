import { afterEach, describe, expect, it, vi } from "vitest"
import sitemap from "@/app/sitemap"
import robots from "@/app/robots"
import { siteOriginFromEnv as configuredOrigin } from "@/lib/seo/default-origin"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"

const apex = "https://eldoriarealms.app"
const alias = "https://v0-dungeons-and-dragons-game-silk.vercel.app"

afterEach(() => vi.unstubAllEnvs())

describe("Eldoria public metadata origins", () => {
  it.each([
    undefined,
    "",
    alias,
    alias.toUpperCase() + "/",
    "https://www.eldoriarealms.app/",
    "http://eldoriarealms.app",
  ])("uses the apex for the public site when configured with %s", (value) => {
    vi.stubEnv("BETTER_AUTH_URL", value)
    expect(siteOriginFromEnv()).toBe(apex)
    const home = publicPageMetadata({ title: "Eldoria", path: "/" })
    expect(home.alternates?.canonical).toBe(apex)
    expect(home.openGraph?.url).toBe(apex)
    const route = publicPageMetadata({ title: "Solo", path: "/play/solo-rpg" })
    expect(route.alternates?.canonical).toBe(apex + "/play/solo-rpg")
    expect(route.openGraph?.url).toBe(apex + "/play/solo-rpg")
    expect(robots().sitemap).toBe(apex + "/sitemap.xml")
    expect(sitemap().every(({ url }) => new URL(url).origin === apex)).toBe(true)
  })

  it.each([
    "http://127.0.0.1:3179",
    "http://localhost:3000",
    "https://eldoria-pr-123.vercel.app",
    "https://reader.example.test/preview",
  ])("preserves the explicitly configured preview %s", (value) => {
    vi.stubEnv("BETTER_AUTH_URL", value + "/")
    expect(siteOriginFromEnv()).toBe(value)
    expect(robots().sitemap).toBe(value + "/sitemap.xml")
  })

  it("keeps transactional mail on the existing configured host", () => {
    vi.stubEnv("BETTER_AUTH_URL", alias)
    expect(siteOriginFromEnv()).toBe(apex)
    expect(configuredOrigin()).toBe(alias)
  })
})
