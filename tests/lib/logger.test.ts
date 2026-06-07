import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { logger, redact } from "@/lib/logger"

// ── redact() ─────────────────────────────────────────────────────────────────

describe("redact", () => {
  it("passes through safe scalar values unchanged", () => {
    const result = redact({ sessionId: "abc-123", level: 5, alive: true, gold: 42 })
    expect(result).toEqual({ sessionId: "abc-123", level: 5, alive: true, gold: 42 })
  })

  it("strips keys matching the sensitive-key pattern", () => {
    const result = redact({
      token: "tok_secret",
      secret: "shh",
      password: "hunter2",
      authorization: "Bearer xyz",
      apiKey: "sk-abc",
      sessionId: "kept",
    })
    expect(result).not.toHaveProperty("token")
    expect(result).not.toHaveProperty("secret")
    expect(result).not.toHaveProperty("password")
    expect(result).not.toHaveProperty("authorization")
    expect(result).not.toHaveProperty("apiKey")
    expect(result).toHaveProperty("sessionId", "kept")
  })

  it("strips keys case-insensitively (Token, SECRET, PASSWORD)", () => {
    const result = redact({ Token: "t", SECRET: "s", PASSWORD: "p", userId: "kept" })
    expect(result).not.toHaveProperty("Token")
    expect(result).not.toHaveProperty("SECRET")
    expect(result).not.toHaveProperty("PASSWORD")
    expect(result).toHaveProperty("userId", "kept")
  })

  it("truncates string values longer than ~500 characters", () => {
    const long = "x".repeat(501)
    const result = redact({ narration: long })
    expect(result.narration).toBe("<…truncated>")
  })

  it("does NOT truncate strings exactly at the 500-character boundary", () => {
    const exact500 = "y".repeat(500)
    const result = redact({ narration: exact500 })
    expect(result.narration).toBe(exact500)
  })

  it("recurses into nested plain objects", () => {
    const result = redact({
      outer: "visible",
      nested: {
        token: "should-be-stripped",
        safeField: "visible",
        deepNested: { password: "gone", safeDeep: "here" },
      },
    })
    expect((result.nested as Record<string, unknown>)).not.toHaveProperty("token")
    expect((result.nested as Record<string, unknown>)).toHaveProperty("safeField", "visible")
    const deep = (result.nested as Record<string, unknown>).deepNested as Record<string, unknown>
    expect(deep).not.toHaveProperty("password")
    expect(deep).toHaveProperty("safeDeep", "here")
  })

  it("does not recurse into arrays (arrays are kept as-is)", () => {
    const arr = ["a", "b", "c"]
    const result = redact({ items: arr })
    expect(result.items).toEqual(["a", "b", "c"])
  })

  it("handles null values without throwing", () => {
    const result = redact({ thing: null })
    expect(result.thing).toBeNull()
  })

  it("handles an empty context object", () => {
    expect(redact({})).toEqual({})
  })

  it("passes through number and boolean values inside safe keys", () => {
    const result = redact({ hp: 14, alive: false })
    expect(result).toEqual({ hp: 14, alive: false })
  })
})

// ── logger output format ──────────────────────────────────────────────────────

describe("logger", () => {
  // Spy on the console methods and restore after each test so spies don't leak.
  let errorSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>
  let logSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("logger.error emits a JSON line via console.error with level/event/timestamp", () => {
    logger.error("dm_unavailable", { sessionId: "sess-1" })

    expect(errorSpy).toHaveBeenCalledOnce()
    const raw = errorSpy.mock.calls[0][0] as string
    const parsed = JSON.parse(raw) as Record<string, unknown>

    expect(parsed.level).toBe("error")
    expect(parsed.event).toBe("dm_unavailable")
    expect(typeof parsed.timestamp).toBe("string")
    // Verify it's a valid ISO date string
    expect(new Date(parsed.timestamp as string).toISOString()).toBe(parsed.timestamp)
    expect(parsed.sessionId).toBe("sess-1")
  })

  it("logger.warn emits a JSON line via console.warn", () => {
    logger.warn("some_warning", { reason: "test" })

    expect(warnSpy).toHaveBeenCalledOnce()
    const raw = warnSpy.mock.calls[0][0] as string
    const parsed = JSON.parse(raw) as Record<string, unknown>

    expect(parsed.level).toBe("warn")
    expect(parsed.event).toBe("some_warning")
    expect(parsed.reason).toBe("test")
  })

  it("logger.info emits a JSON line via console.log", () => {
    logger.info("startup", { version: "1.0" })

    expect(logSpy).toHaveBeenCalledOnce()
    const raw = logSpy.mock.calls[0][0] as string
    const parsed = JSON.parse(raw) as Record<string, unknown>

    expect(parsed.level).toBe("info")
    expect(parsed.event).toBe("startup")
    expect(parsed.version).toBe("1.0")
  })

  it("logger.error strips sensitive keys before emission", () => {
    logger.error("auth_failure", { userId: "u-1", token: "tok_sensitive", sessionId: "s-1" })

    const raw = errorSpy.mock.calls[0][0] as string
    const parsed = JSON.parse(raw) as Record<string, unknown>

    expect(parsed).not.toHaveProperty("token")
    expect(parsed.userId).toBe("u-1")
    expect(parsed.sessionId).toBe("s-1")
  })

  it("logger.error truncates long string values", () => {
    const longString = "z".repeat(600)
    logger.error("oversized_payload", { bigField: longString })

    const raw = errorSpy.mock.calls[0][0] as string
    const parsed = JSON.parse(raw) as Record<string, unknown>

    expect(parsed.bigField).toBe("<…truncated>")
  })

  it("emits valid JSON even with no context supplied", () => {
    logger.error("bare_event")

    const raw = errorSpy.mock.calls[0][0] as string
    expect(() => JSON.parse(raw)).not.toThrow()
    const parsed = JSON.parse(raw) as Record<string, unknown>
    expect(parsed.level).toBe("error")
    expect(parsed.event).toBe("bare_event")
  })

  it("each call emits exactly one line (no multi-line splitting)", () => {
    logger.error("single_line_check", { foo: "bar" })

    const raw = errorSpy.mock.calls[0][0] as string
    // A JSON.stringify result must not contain unescaped newlines at the top level
    expect(raw.split("\n")).toHaveLength(1)
  })
})
