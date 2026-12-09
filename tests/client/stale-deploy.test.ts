import { describe, expect, it } from "vitest"
import { isStaleDeployClientError } from "@/lib/client/stale-deploy"

describe("isStaleDeployClientError", () => {
  it("detects missing server action messages", () => {
    expect(isStaleDeployClientError(new Error('Server Action "abc" was not found'))).toBe(true)
    expect(isStaleDeployClientError(new Error("Failed to find Server Action"))).toBe(true)
    expect(isStaleDeployClientError("server action not found")).toBe(true)
  })

  it("detects chunk load failures", () => {
    const err = new Error("Loading chunk 123 failed")
    err.name = "ChunkLoadError"
    expect(isStaleDeployClientError(err)).toBe(true)
    expect(isStaleDeployClientError(new Error("Failed to fetch dynamically imported module"))).toBe(true)
  })

  it("ignores unrelated errors", () => {
    expect(isStaleDeployClientError(new Error("STORY_INIT_FAILED"))).toBe(false)
    expect(isStaleDeployClientError(null)).toBe(false)
  })
})