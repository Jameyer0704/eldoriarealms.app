import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  getAuthSession: vi.fn(),
}))

vi.mock("@/lib/billing/owner-access", () => ({
  isOwnerUser: vi.fn(),
}))

import { getAuthSession } from "@/lib/auth"
import { isOwnerUser } from "@/lib/billing/owner-access"
import { requireOwnerSession } from "@/lib/affiliates/director-auth"

describe("requireOwnerSession", () => {
  beforeEach(() => {
    vi.mocked(getAuthSession).mockReset()
    vi.mocked(isOwnerUser).mockReset()
    delete process.env.OWNER_EMAILS
  })

  it("returns 401 when signed out", async () => {
    vi.mocked(getAuthSession).mockResolvedValue(null)
    const result = await requireOwnerSession()
    expect(result).toEqual({ ok: false, status: 401 })
  })

  it("returns 403 for signed-in non-owner", async () => {
    vi.mocked(getAuthSession).mockResolvedValue({ user: { id: "u1" } } as never)
    vi.mocked(isOwnerUser).mockResolvedValue(false)
    const result = await requireOwnerSession()
    expect(result).toEqual({ ok: false, status: 403 })
  })

  it("returns 403 when OWNER_EMAILS is empty", async () => {
    process.env.OWNER_EMAILS = ""
    vi.mocked(getAuthSession).mockResolvedValue({ user: { id: "u1" } } as never)
    vi.mocked(isOwnerUser).mockResolvedValue(false)
    const result = await requireOwnerSession()
    expect(result).toEqual({ ok: false, status: 403 })
  })

  it("returns userId for verified owner in OWNER_EMAILS", async () => {
    process.env.OWNER_EMAILS = "owner@example.com"
    vi.mocked(getAuthSession).mockResolvedValue({ user: { id: "owner-1" } } as never)
    vi.mocked(isOwnerUser).mockResolvedValue(true)
    const result = await requireOwnerSession()
    expect(result).toEqual({ ok: true, userId: "owner-1" })
  })
})