import { afterEach, beforeEach, expect, it, vi } from "vitest"
import {
  createGameSession,
  createGameWithEmptyPlayer,
  setSessionContentMode,
} from "@/app/actions/game-actions"
import { readMatureOptIn, writeMatureOptIn } from "@/lib/mature/mature-opt-in"

const fake = vi.hoisted(() => ({
  session: vi.fn(),
  adult: vi.fn(),
  where: vi.fn(),
  update: vi.fn(),
  insert: vi.fn(),
  seats: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  getAuthSession: fake.session,
  requireAccountUser: async () => ({ id: "hero" }),
  requirePlayUser: async () => ({ id: "hero" }),
  isAdultAccount: fake.adult,
  isAdultUserId: async () => true,
}))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => ({ from: () => ({ where: fake.where }) }),
    transaction: async (run: (tx: unknown) => Promise<unknown>) =>
      run({
        select: () => ({
          from: () => ({
            where: () => ({ for: async () => [{ owner_user_id: "hero" }], then: fake.seats }),
          }),
        }),
        update: fake.update,
      }),
    insert: fake.insert,
    update: fake.update,
  },
}))
vi.mock("@/lib/billing/entitlements", () => ({ assertCanCreateAdventure: vi.fn() }))
vi.mock("@/app/actions/party-actions", () => ({ assertCanJoinSession: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
const row = {
  email: "hero@example.test",
  dateOfBirth: new Date("2000-01-01"),
  matureOptIn: true,
  matureAttestedAt: new Date("2025-01-01"),
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"))
  fake.session.mockResolvedValue({ user: { id: "hero", email: row.email } })
  fake.adult.mockResolvedValue(true)
  fake.where.mockResolvedValue([row])
  fake.seats.mockImplementation((resolve: (seats: unknown[]) => void) => resolve([{ user_id: "hero" }]))
  fake.update.mockReturnValue({ set: () => ({ where: async () => {} }) })
})
afterEach(() => vi.useRealTimers())
it.each([
  { matureOptIn: false },
  { matureAttestedAt: null },
  { matureAttestedAt: new Date("invalid") },
  { matureAttestedAt: new Date("2027-01-01") },
  { matureAttestedAt: new Date("2017-12-31") },
  { dateOfBirth: null },
])("denies both campaign creation paths and mode changes for %j", async (fields) => {
  fake.where.mockResolvedValue([{ ...row, ...fields }])
  await expect(createGameSession("Test", true, true)).rejects.toThrow("MATURE_OPT_IN_REQUIRED")
  await expect(createGameWithEmptyPlayer("Test", true, true)).rejects.toThrow("MATURE_OPT_IN_REQUIRED")
  fake.where.mockResolvedValueOnce([{ owner_user_id: "hero" }])
  expect(await setSessionContentMode("tale", true)).toEqual({
    ok: false,
    code: "MATURE_OPT_IN_REQUIRED",
  })
  expect(fake.insert).not.toHaveBeenCalled()
  expect(fake.update).not.toHaveBeenCalled()
})
it("requires the same signed-in adult identity and real booleans", async () => {
  fake.session.mockResolvedValue({ user: { id: "other" } })
  await expect(createGameSession("Test", true, true)).rejects.toThrow("MATURE_SIGN_IN_REQUIRED")
  expect((await writeMatureOptIn("hero", true, { attestationAccepted: true })).ok).toBe(false)
  expect(
    (await writeMatureOptIn("hero", "false" as unknown as boolean, { attestationAccepted: true })).ok,
  ).toBe(false)
  expect((await setSessionContentMode("tale", "false" as unknown as boolean)).ok).toBe(false)
  expect(fake.update).not.toHaveBeenCalled()
  expect(fake.insert).not.toHaveBeenCalled()
})
it("blocks missing acknowledgement, missing birthdays and underage accounts", async () => {
  expect(await writeMatureOptIn("hero", true)).toEqual({ ok: false, code: "ATTESTATION_REQUIRED" })
  fake.where
    .mockResolvedValueOnce([{ dateOfBirth: null }])
    .mockResolvedValueOnce([{ dateOfBirth: new Date("2008-12-16") }])
  expect(await writeMatureOptIn("hero", true, { attestationAccepted: true })).toEqual({
    ok: false,
    code: "DOB_MISSING",
  })
  expect(await writeMatureOptIn("hero", true, { attestationAccepted: true })).toEqual({
    ok: false,
    code: "AGE",
  })
  expect(fake.insert).not.toHaveBeenCalled()
})
it("accepts an attested adult and preserves turning off after revocation", async () => {
  expect((await readMatureOptIn("hero")).attestedAt).toEqual(row.matureAttestedAt)
  fake.where.mockResolvedValueOnce([{ owner_user_id: "hero" }])
  expect(await setSessionContentMode("tale", true)).toEqual({ ok: true })
  fake.adult.mockResolvedValue(false)
  fake.where.mockResolvedValueOnce([{ owner_user_id: "hero" }])
  expect(await setSessionContentMode("tale", false)).toEqual({ ok: true })
  expect(fake.update).toHaveBeenCalledTimes(2)
})
