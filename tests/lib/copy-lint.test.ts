import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { formatGenderForPortrait, buildRomancePreferenceGuidance } from "@/lib/game/character-meta"
import type { CharacterMeta } from "@/lib/game/character-meta"

const root = process.cwd()

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

function walk(rel: string): string[] {
  const abs = path.join(root, rel)
  if (!fs.existsSync(abs)) return []
  const stat = fs.statSync(abs)
  if (stat.isFile()) return [rel]
  return fs.readdirSync(abs).flatMap((name) => walk(path.join(rel, name)))
}

const PRICING_SURFACES = [
  ...walk("app/pricing"),
  ...walk("components/billing"),
  ...walk("components/marketing"),
  "components/game/in-game-upgrade-modal.tsx",
  "lib/billing/catalog.json",
].filter((rel) => /\.(tsx|ts|json)$/.test(rel))

const USER_FACING_AGE_COPY = [
  "app/terms/page.tsx",
  "app/privacy/page.tsx",
  "app/refunds/page.tsx",
  "app/content-policy/page.tsx",
  "app/cookies/page.tsx",
  "app/acceptable-use/page.tsx",
  "app/dmca/page.tsx",
  "app/ai-disclosure/page.tsx",
  "app/account/account-client.tsx",
  "app/account/page.tsx",
  "components/onboarding.tsx",
  "components/auth/auth-form.tsx",
  "components/legal/legal-shell.tsx",
  "components/legal/site-footer.tsx",
  "components/legal/cookie-banner.tsx",
  "components/legal/cookie-preferences-dialog.tsx",
  "components/legal/terms-reaccept-dialog.tsx",
  "app/affiliate-terms/page.tsx",
  "app/affiliates/page.tsx",
  "components/affiliates/portal.tsx",
  "components/affiliates/statement-cards.tsx",
  "app/r/[code]/route.ts",
  "README.md",
]

describe("launch copy", () => {
  it("never mentions mature mode or nsfw on pricing or billing surfaces", () => {
    for (const rel of PRICING_SURFACES) {
      expect(read(rel), rel).not.toMatch(/mature|nsfw/i)
    }
  })

  it("never says 21+ in user-facing legal, account, or onboarding copy", () => {
    const banned = /21\+|21 years/
    for (const rel of USER_FACING_AGE_COPY) {
      if (!fs.existsSync(path.join(root, rel))) continue
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  const PUBLIC_MARKETING_SURFACES = [
    "app/page.tsx",
    "app/layout.tsx",
    "app/sitemap.ts",
    "app/robots.ts",
    "app/opengraph-image.alt.txt",
    "app/manifest.ts",
    "lib/seo/positioning.ts",
    "lib/seo/public-routes.ts",
    "components/marketing/explore-eldoria.tsx",
    "components/home-page-client.tsx",
    "components/game-lobby.tsx",
    "components/marketing/home-expanse.tsx",
    "lib/game/daily-chronicle.ts",
    "components/game/daily-chronicle-card.tsx",
    "components/content-warning.tsx",
    "components/onboarding.tsx",
    "components/marketing/lobby-pricing-teaser.tsx",
    "components/game/coach-mark.tsx",
    "components/game/streak-recap-card.tsx",
    "components/game/share-keepsake-button.tsx",
    "components/game/in-game-upgrade-modal.tsx",
    "components/game/difficulty-picker.tsx",
    "app/pricing/page.tsx",
    "app/affiliate-terms/page.tsx",
    "app/affiliates/page.tsx",
    "components/affiliates/portal.tsx",
    "app/world/route.ts",
    "app/world/[slug]/page.tsx",
    "app/play/[slug]/page.tsx",
    "lib/seo/play-landings.ts",
    "lib/seo/world-realms.ts",
    "components/marketing/realm-article.tsx",
    "components/marketing/public-shell.tsx",
    "components/marketing/world-index.tsx",
    "lib/game/starter-scenarios.ts",
    "components/game/scenario-gallery.tsx",
    "components/billing/turn-upgrade-sheet.tsx",
    "components/marketing/lore-article.tsx",
    "components/marketing/play-landing.tsx",
    "lib/world/lore-pages.ts",
    "lib/world/eldoria-bible.ts",
    "lib/world/npc-cast.ts",
    "lib/seo/json-ld.ts",
    "lib/seo/og-card-data.ts",
    "app/world/[slug]/opengraph-image.tsx",
    "app/play/[slug]/opengraph-image.tsx",
    "lib/affiliates/promo-kit.ts",
    "components/affiliates/promo-kit-card.tsx",
    "lib/billing/spend-breaker-math.ts",
    "lib/email.ts",
    "components/admin/funnel-card.tsx",
    "components/pwa/ios-install-prompt.tsx",
    "components/legal/site-footer.tsx",
    "app/join/[sessionId]/page.tsx",
    "app/join/[sessionId]/client.tsx",
    "components/waiting-room.tsx",
    "components/game/continue-adventure-card.tsx",
    "components/growth/invite-friend-card.tsx",
    "app/invite/[code]/route.ts",
    "lib/growth/player-referral-math.ts",
    "lib/growth/invite-copy.ts",
    "app/cookies/page.tsx",
    "components/growth/quote-share-card.tsx",
    "components/hud/reading-comfort.tsx",
    "components/game/jump-to-latest.tsx",
    "hooks/useReaderPreferences.ts",
    "lib/audio/sfx.ts",
    "lib/game/reader-preferences.ts",
    "components/game/campaign-library.tsx",
    "components/game/custom-world-builder.tsx",
    "components/game/approach-pills.tsx",
    "components/game/d20-roll-banner.tsx",
    "lib/game/campaign-library.ts",
    "lib/game/custom-world.ts",
    "lib/game/approach.ts",
    "app/actions/campaign-library-actions.ts",
    "app/faq/page.tsx",
    "lib/seo/faq-data.ts",
  ]

  it("keeps the public FAQ copy PG-13 and on the sitemap", () => {
    const banned = /mature|adult|nsfw|18\+|21\+|erotica|spicy/i
    for (const rel of ["app/faq/page.tsx", "lib/seo/faq-data.ts"]) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("app/sitemap.ts")).toContain("allPublicSitemapPaths")
    expect(read("lib/seo/public-routes.ts")).toContain('"/faq"')
  })

  it("keeps starter scenarios and the upgrade sheet free of mature wording", () => {
    const files = [
      "lib/game/starter-scenarios.ts",
      "components/game/scenario-gallery.tsx",
      "components/billing/turn-upgrade-sheet.tsx",
      "components/hud/character-sheet.tsx",
      "lib/game/story-export.ts",
      "components/marketing/world-index.tsx",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("never mentions mature mode on the homepage, SEO files, or affiliate surfaces", () => {
    for (const rel of PUBLIC_MARKETING_SURFACES) {
      if (!fs.existsSync(path.join(root, rel))) continue
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("keeps the campaign library, custom world builder, and approach UI free of mature wording", () => {
    const files = [
      "components/game/campaign-library.tsx",
      "components/game/custom-world-builder.tsx",
      "components/game/approach-pills.tsx",
      "components/game/d20-roll-banner.tsx",
      "lib/game/campaign-library.ts",
      "lib/game/custom-world.ts",
      "lib/game/approach.ts",
      "app/actions/campaign-library-actions.ts",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
    expect(read("app/sitemap.ts")).not.toMatch(/custom-world|campaign-library/)
  })

  it("keeps quote cards and reader controls free of mature wording", () => {
    const files = [
      "components/growth/quote-share-card.tsx",
      "components/hud/reading-comfort.tsx",
      "components/game/jump-to-latest.tsx",
      "components/hud/story-bookmark-button.tsx",
      "hooks/useReaderPreferences.ts",
      "lib/audio/sfx.ts",
      "lib/game/reader-preferences.ts",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
    expect(read("components/growth/quote-share-card.tsx")).toMatch(/QUOTE_PRIVATE_NOTE/)
    expect(read("components/hud/reading-comfort.tsx")).toMatch(/Sound effects/)
    expect(read("app/sitemap.ts")).not.toMatch(/quote-share|bookmark/)
  })

  it("keeps the guest save-story prompt free of mature wording", () => {
    for (const rel of [
      "components/game/save-story-banner.tsx",
      "lib/game/save-story.ts",
      "app/auth/continue/page.tsx",
    ]) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("keeps milestone and play SEO surfaces free of mature wording", () => {
    const files = [
      "components/hud/milestones-strip.tsx",
      "lib/game/milestones.ts",
      "app/play/[slug]/page.tsx",
      "lib/seo/play-landings.ts",
      "lib/seo/json-ld.ts",
      "components/marketing/play-landing.tsx",
      "components/marketing/public-shell.tsx",
      "lib/seo/public-routes.ts",
      "app/sitemap.ts",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
    const routes = read("lib/seo/public-routes.ts")
    expect(routes).toMatch(/gothic-romance/)
    expect(routes).toMatch(/coop-rpg/)
  })

  it("keeps the daily chronicle free of mature wording", () => {
    const files = [
      "lib/game/daily-chronicle.ts",
      "components/game/daily-chronicle-card.tsx",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("keeps realm chronicles free of mature wording", () => {
    const files = ["lib/seo/world-realms.ts", "components/marketing/realm-article.tsx"]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
    expect(read("lib/seo/public-routes.ts")).toMatch(/worldRealmPaths/)
    expect(read("app/sitemap.ts")).toMatch(/allPublicSitemapPaths/)
    expect(read("components/marketing/world-index.tsx")).toMatch(/WORLD_REALMS/)
  })

  it("keeps the chapter recap free of mature wording", () => {
    for (const rel of ["lib/game/chapter-recap.ts", "components/game/chapter-recap-card.tsx"]) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("keeps the pricing FAQ free of mature wording", () => {
    const files = [
      "lib/pricing/faq.ts",
      "components/marketing/pricing-faq.tsx",
      "components/marketing/pricing-compare.tsx",
      "app/pricing/page.tsx",
      "app/pricing/pricing-client.tsx",
      "lib/seo/json-ld.ts",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("app/pricing/page.tsx")).toMatch(/faqPageJsonLd/)
  })

  it("keeps the hero card and companion codex free of banned share words", () => {
    const files = [
      "lib/game/hero-card.ts",
      "components/game/hero-card-share.tsx",
      "lib/game/companion-codex.ts",
      "components/game/companion-codex.tsx",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    }
  })

  it("keeps adventurer stats free of mature wording", () => {
    const files = ["lib/game/campaign-stats.ts", "components/game/campaign-stats-summary.tsx"]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps the wave 17 public teaser and quick-build copy free of mature wording", () => {
    const files = [
      "lib/marketing/sample-chronicle.ts",
      "components/marketing/sample-turn-preview.tsx",
      "lib/game/hero-archetypes.ts",
      "components/character/quick-archetype-picker.tsx",
      "lib/game/world-map-log.ts",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    }
  })

  it("keeps the co-op invite card free of banned wording", () => {
    const files = ["lib/seo/join-og.ts", "app/join/[sessionId]/opengraph-image.tsx"]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("app/join/[sessionId]/opengraph-image.tsx")).not.toMatch(/from "@\/lib\/db"|story_memory|content_mode/)
  })

  it("keeps wave 19 OG cards free of banned wording", () => {
    const files = [
      "lib/seo/og-card-data.ts",
      "app/world/[slug]/opengraph-image.tsx",
      "app/play/[slug]/opengraph-image.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("lib/seo/og-card-data.ts")).not.toMatch(/formatAppearance|lookVibe|character-meta/)
  })

  it("keeps wave 19 affiliate promo copy free of banned wording", () => {
    const files = [
      "lib/affiliates/promo-kit.ts",
      "components/affiliates/promo-kit-card.tsx",
      "components/affiliates/portal.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps wave 21 related guides free of banned wording", () => {
    const files = [
      "lib/seo/related-links.ts",
      "components/marketing/related-guides.tsx",
      "components/marketing/realm-article.tsx",
      "components/marketing/play-landing.tsx",
      "app/play/[slug]/page.tsx",
      "app/world/[slug]/page.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps the worlds directory and the how-to-play copy free of banned wording", () => {
    const files = [
      "app/worlds/page.tsx",
      "app/worlds/worlds-directory-client.tsx",
      "lib/seo/worlds-directory.ts",
      "lib/game/quick-reference.ts",
      "components/hud/quick-reference-modal.tsx",
    ]
    const banned = /mature|adult|nsfw|erotica|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps the guides hub free of banned wording", () => {
    const files = [
      "app/guides/page.tsx",
      "app/guides/guides-directory-client.tsx",
      "lib/seo/guides-directory.ts",
    ]
    const banned = /mature|adult|nsfw|erotica|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps the library catalog and drawer sheets free of banned substrings", () => {
    const files = [
      "lib/content/items.ts",
      "lib/content/npcs.ts",
      "lib/content/quests.ts",
      "lib/content/powers.ts",
      "lib/game/library-retrieve.ts",
      "components/hud/inventory-panel.tsx",
      "components/game/library-codex.tsx",
      "components/game/quest-sheet.tsx",
      "components/game/power-sheet.tsx",
    ]
    const banned = /mature|adult|nsfw|erotica|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps release 2 and 3 hero and place surfaces free of banned public substrings", () => {
    const files = [
      "lib/content/hero.ts",
      "lib/content/places.ts",
      "lib/game/prompt-hero-card.ts",
      "components/character-creator/creator-flow.tsx",
      "components/marketing/lore-article.tsx",
      "components/game/approach-pills.tsx",
    ]
    const banned = /mature|adult|nsfw|erotica|18\+|21\+/
    for (const rel of files) {
      expect(read(rel), rel).not.toMatch(banned)
    }
  })

  it("keeps unrendered portrait age anchors", () => {
    const meta = { gender: "woman" } as CharacterMeta
    expect(formatGenderForPortrait({ ...meta, gender: "woman" })).toContain("clearly 21+")
    expect(formatGenderForPortrait({ ...meta, gender: "man" })).toContain("clearly 21+")
    expect(formatGenderForPortrait({ ...meta, gender: "nonbinary" })).toContain("clearly 21+")
    const guidance = buildRomancePreferenceGuidance({ loveInterest: "women" } as CharacterMeta, true)
    expect(guidance).not.toMatch(/21\+/)
    expect(guidance).toMatch(/18\+/)
  })
})