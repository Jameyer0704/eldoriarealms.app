import { describe, it, expect } from "vitest"
import { isActiveStatus, stripeProcessor } from "@/lib/billing/processor"

describe("isActiveStatus", () => {
  it("treats active and trialing as active", () => {
    expect(isActiveStatus("active")).toBe(true)
    expect(isActiveStatus("trialing")).toBe(true)
  })
  it("treats everything else as inactive", () => {
    for (const s of ["canceled", "incomplete", "past_due", "unpaid", "paused", ""]) {
      expect(isActiveStatus(s), s).toBe(false)
    }
  })
})

describe("stripeProcessor", () => {
  it("is named stripe", () => {
    expect(stripeProcessor.name).toBe("stripe")
  })
  it("passes our internal plan id straight through", () => {
    expect(stripeProcessor.resolvePlanId("medium")).toBe("medium")
    expect(stripeProcessor.resolvePlanId("")).toBeNull()
  })
})
