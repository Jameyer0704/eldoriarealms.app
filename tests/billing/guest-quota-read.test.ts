import fs from "node:fs"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { GUEST_TURN_CAP, GUEST_TURN_LIMIT } from "@/lib/billing/guest-turns"

const getUserId = vi.fn()
const isGuest = vi.fn()
const checkAiQuota = vi.fn()

const sessionRows: unknown[][] = []
const playerRows: unknown[][] = []
const userRows: unknown[][] = []

vi.mock("@/lib/auth", () => ({
  getUserId: (...args: unknown[]) => getUserId(...args),
  isGuest: (...args: unknown[]) => isGuest(...args),
}))

vi.mock("@/lib/billing/quota", () => ({
  checkAiQuota: (...args: unknown[]) => checkAiQuota(...args),
}))

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => {
      let table = "unknown"
      const chain = {
        from: (source: { [key: string]: unknown }) => {
          table = "id" in source && "owner_user_id" in source
            ? "sessions"
            : "email" in source
              ? "users"
              : "players"
          return chain
        },
        where: () => {
          const rows =
            table === "sessions"
              ? (sessionRows.shift() ?? [])
              : table === "users"
                ? (userRows.shift() ?? [])
                : (playerRows.shift() ?? [])
          return Promise.resolve(rows)
        },
      }
      return chain
    },
  },
}))

import { getMyQuota, getPartyTurnQuota } from "@/app/actions/billing-actions"

const SESSION = "11111111-1111-4111-8111-111111111111"
const GUEST = "guest-user"

describe("guest quota reads", () => {
  beforeEach(() => {
    getUserId.mockReset()
    isGuest.mockReset()
    checkAiQuota.mockReset()
    sessionRows.length = 0
    playerRows.length = 0
    userRows.length = 0
    getUserId.mockResolvedValue(GUEST)
    isGuest.mockResolvedValue(true)
  })

  it("returns an exhausted quota view when the guest cap is hit", async () => {
    checkAiQuota.mockRejectedValue(new Error(GUEST_TURN_LIMIT))

    const view = await getMyQuota()

    expect(view.used).toBe(GUEST_TURN_CAP)
    expect(view.limit).toBe(GUEST_TURN_CAP)
    expect(view.used).toBeGreaterThanOrEqual(view.limit ?? 0)
    expect(view.nearLimit).toBe(true)
    expect(checkAiQuota).toHaveBeenCalled()
  })

  it("returns the same exhausted view from the party quota read", async () => {
    sessionRows.push([{ id: SESSION, owner_user_id: GUEST }])
    playerRows.push([{ id: "seat" }])
    playerRows.push([{ id: "seat" }])
    userRows.push([{ email: `${GUEST}@anonymous.eldoria` }])
    checkAiQuota.mockRejectedValue(new Error(GUEST_TURN_LIMIT))

    const view = await getPartyTurnQuota(SESSION)

    expect(view.payer).toBe("you")
    expect(view.used).toBe(GUEST_TURN_CAP)
    expect(view.limit).toBe(GUEST_TURN_CAP)
  })

  it("still throws a non-limit quota failure", async () => {
    checkAiQuota.mockRejectedValue(new Error("QUOTA_UNAVAILABLE"))
    await expect(getMyQuota()).rejects.toThrow("QUOTA_UNAVAILABLE")
  })

  it("keeps the guest-cap throw on the spend path", () => {
    const quota = fs.readFileSync("lib/billing/quota.ts", "utf8")
    expect(quota).toMatch(/err\.message === GUEST_TURN_LIMIT\) throw err/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/await checkAiQuota\(billedUserId/)
    expect(engine).not.toMatch(/exhaustedGuestQuotaView/)
  })
})
