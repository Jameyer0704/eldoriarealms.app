export interface AccountExport {
  exportedAt: string
  product: "eldoria"
  profile: {
    id: string
    name: string
    email: string
    emailVerified: boolean
    createdAt: string
    dateOfBirth: string | null
    termsAcceptedAt: string | null
    termsVersion: string | null
    privacyVersion: string | null
    turnCredits: number
  }
  characters: Array<{
    id: string
    sessionId: string
    characterName: string | null
    characterClass: string | null
    characterRace: string | null
    level: number
    location: string | null
  }>
  sessions: Array<{
    id: string
    name: string
    status: string
    contentMode: string | null
    createdAt: string
    storyMemory: Record<string, unknown> | null
  }>
  billing: {
    stripeCustomerId: string | null
    subscriptions: Array<{
      plan: string
      status: string
      periodEnd: string | null
      cancelAtPeriodEnd: boolean | null
    }>
    packPurchases: Array<{
      turns: number
      refunded: boolean
      createdAt: string
    }>
  }
}

function iso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === "string") {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  return null
}

export function buildAccountExport(input: {
  exportedAt: string
  profile: Record<string, unknown>
  characters: Array<Record<string, unknown>>
  sessions: Array<Record<string, unknown>>
  subscriptions: Array<Record<string, unknown>>
  packPurchases: Array<Record<string, unknown>>
}): AccountExport {
  const p = input.profile
  return {
    exportedAt: input.exportedAt,
    product: "eldoria",
    profile: {
      id: String(p.id ?? ""),
      name: String(p.name ?? ""),
      email: String(p.email ?? ""),
      emailVerified: Boolean(p.emailVerified),
      createdAt: iso(p.createdAt) ?? input.exportedAt,
      dateOfBirth: iso(p.dateOfBirth),
      termsAcceptedAt: iso(p.termsAcceptedAt),
      termsVersion: p.termsVersion != null ? String(p.termsVersion) : null,
      privacyVersion: p.privacyVersion != null ? String(p.privacyVersion) : null,
      turnCredits: Number(p.turnCredits ?? 0),
    },
    characters: input.characters.map((c) => ({
      id: String(c.id ?? ""),
      sessionId: String(c.session_id ?? c.sessionId ?? ""),
      characterName: c.character_name != null ? String(c.character_name) : null,
      characterClass: c.character_class != null ? String(c.character_class) : null,
      characterRace: c.character_race != null ? String(c.character_race) : null,
      level: Number(c.level ?? 1),
      location: c.location != null ? String(c.location) : null,
    })),
    sessions: input.sessions.map((s) => ({
      id: String(s.id ?? ""),
      name: String(s.name ?? ""),
      status: String(s.status ?? ""),
      contentMode:
        s.content_mode != null
          ? String(s.content_mode)
          : s.contentMode != null
            ? String(s.contentMode)
            : null,
      createdAt: iso(s.created_at ?? s.createdAt) ?? input.exportedAt,
      storyMemory:
        s.story_memory && typeof s.story_memory === "object"
          ? (s.story_memory as Record<string, unknown>)
          : s.storyMemory && typeof s.storyMemory === "object"
            ? (s.storyMemory as Record<string, unknown>)
            : null,
    })),
    billing: {
      stripeCustomerId:
        p.stripeCustomerId != null ? String(p.stripeCustomerId) : null,
      subscriptions: input.subscriptions.map((sub) => ({
        plan: String(sub.plan ?? ""),
        status: String(sub.status ?? ""),
        periodEnd: iso(sub.periodEnd),
        cancelAtPeriodEnd:
          sub.cancelAtPeriodEnd === null || sub.cancelAtPeriodEnd === undefined
            ? null
            : Boolean(sub.cancelAtPeriodEnd),
      })),
      packPurchases: input.packPurchases.map((pack) => ({
        turns: Number(pack.turns ?? 0),
        refunded: Boolean(pack.refunded),
        createdAt: iso(pack.createdAt ?? pack.created_at) ?? input.exportedAt,
      })),
    },
  }
}