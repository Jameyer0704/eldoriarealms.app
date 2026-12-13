import { describe, expect, it } from "vitest"
import { iosKeyboardOffsetPx } from "@/lib/client/ios-keyboard"

describe("ios keyboard offset", () => {
  it("reports a keyboard inset and never a negative offset", () => {
    expect(iosKeyboardOffsetPx(800, 500, 0)).toBe(300)
    expect(iosKeyboardOffsetPx(800, 820, 0)).toBe(0)
    expect(iosKeyboardOffsetPx(700, 400, 40)).toBe(260)
  })
})