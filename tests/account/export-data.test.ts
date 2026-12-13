import { describe, expect, it } from "vitest"
import { buildAccountExport } from "@/lib/account/export-data"

describe("buildAccountExport", () => {
  it("strips secrets and keeps only export fields", () => {
    const exported = buildAccountExport({
      exportedAt: "2026-12-13T00:00:00.000Z",
      profile: {
        id: "u1",
        name: "Hero",
        email: "hero@example.com",
        emailVerified: true,
        createdAt: new Date("2026-01-01"),
        dateOfBirth: null,
        termsAcceptedAt: null,
        termsVersion: null,
        privacyVersion: null,
        turnCredits: 3,
        password: "secret",
        accessToken: "at",
        refreshToken: "rt",
        idToken: "idt",
        token: "tok",
        stripeCustomerId: "cus_1",
      },
      characters: [
        {
          id: "p1",
          session_id: "s1",
          character_name: "Aria",
          character_class: "bard",
          character_race: "elf",
          level: 2,
          location: "Rivervale",
          action_hash: "hash",
          invite_token: "inv",
          player_token: "pt",
          image_url: "data:image/png;base64,abc",
        },
      ],
      sessions: [
        {
          id: "s1",
          name: "Campaign",
          status: "playing",
          content_mode: "standard",
          created_at: new Date("2026-02-01"),
          story_memory: { beat: "intro" },
        },
      ],
      subscriptions: [
        {
          plan: "basic",
          status: "active",
          periodEnd: new Date("2026-03-01"),
          cancelAtPeriodEnd: false,
        },
      ],
      packPurchases: [{ turns: 35, refunded: false, createdAt: new Date("2026-02-15") }],
    })

    const json = JSON.stringify(exported)
    expect(json).not.toMatch(/password|accessToken|refreshToken|idToken|token|action_hash|invite_token|player_token|image_url/)
    expect(json).not.toContain("data:image")
    expect(exported.product).toBe("eldoria")
    expect(exported.profile.email).toBe("hero@example.com")
    expect(exported.sessions[0]?.storyMemory).toEqual({ beat: "intro" })
  })
})