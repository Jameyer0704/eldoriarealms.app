import fs from "node:fs"
import { describe, expect, it, vi, beforeEach } from "vitest"

const insertValues = vi.hoisted(() => vi.fn())
const returningMock = vi.hoisted(() => vi.fn())
const updateSet = vi.hoisted(() => vi.fn())
const loggerError = vi.hoisted(() => vi.fn())

vi.mock("@/lib/db/index", () => ({
  db: {
    insert: () => ({
      values: (v: unknown) => {
        insertValues(v)
        return {
          returning: returningMock,
        }
      },
    }),
    update: () => ({
      set: (patch: unknown) => {
        updateSet(patch)
        return {
          where: () => Promise.reject(new Error("update failed")),
        }
      },
    }),
  },
}))

vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: loggerError },
}))

import { recordAiCall, updateAiCallCost } from "@/lib/billing/quota"

describe("recordAiCall", () => {
  beforeEach(() => {
    insertValues.mockReset()
    returningMock.mockReset()
    loggerError.mockReset()
    returningMock.mockResolvedValue([{ id: "audit-1" }])
  })

  it("inserts a non-null action_hash when omitted", async () => {
    await recordAiCall({ userId: "u1", kind: "turn" })
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({ action_hash: "metered", user_id: "u1" }),
    )
  })

  it("maps image kind to scene_art call_type", async () => {
    await recordAiCall({ userId: "u1", kind: "image" })
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "image", call_type: "scene_art" }),
    )
  })

  it("maps memory kind to memory_update call_type", async () => {
    await recordAiCall({ userId: "u1", kind: "memory" })
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "memory", call_type: "memory_update" }),
    )
  })

  it("falls back to legacy columns on 42703", async () => {
    let attempt = 0
    returningMock.mockImplementation(() => {
      attempt += 1
      if (attempt === 1) {
        return Promise.reject({ code: "42703" })
      }
      return Promise.resolve([{ id: "audit-legacy" }])
    })
    const id = await recordAiCall({ userId: "u1", kind: "turn" })
    expect(id).toBe("audit-legacy")
    const legacy = insertValues.mock.calls[1]?.[0] as Record<string, unknown>
    expect(legacy).not.toHaveProperty("provider")
    expect(legacy).not.toHaveProperty("call_type")
    expect(legacy).not.toHaveProperty("estimated_cost_microcents")
    expect(legacy).not.toHaveProperty("status")
  })

  it("retries with null user_id on 23503", async () => {
    let attempt = 0
    returningMock.mockImplementation(() => {
      attempt += 1
      if (attempt === 1) {
        return Promise.reject({ code: "23503" })
      }
      return Promise.resolve([{ id: "audit-null-user" }])
    })
    const id = await recordAiCall({ userId: "gone", kind: "turn" })
    expect(id).toBe("audit-null-user")
    expect(insertValues).toHaveBeenLastCalledWith(
      expect.objectContaining({ user_id: null }),
    )
  })

  it("returns null and logs on generic insert errors", async () => {
    returningMock.mockRejectedValue(new Error("db down"))
    const id = await recordAiCall({ userId: "u1", kind: "turn" })
    expect(id).toBeNull()
    expect(loggerError).toHaveBeenCalledWith(
      "ai_call_metering_failed",
      expect.objectContaining({ kind: "turn" }),
    )
  })

  it("updateAiCallCost swallows update errors", async () => {
    await expect(
      updateAiCallCost("audit-1", { status: "error", estimatedCostMicrocents: 0 }),
    ).resolves.toBeUndefined()
  })
})

describe("tts route", () => {
  it("does not meter TTS and returns 410", () => {
    const tts = fs.readFileSync("app/api/tts/route.ts", "utf8")
    expect(tts).not.toContain("recordAiCall")
    expect(tts).toContain("410")
  })
})