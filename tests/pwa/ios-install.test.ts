import { describe, expect, it } from "vitest"
import {
  dismissIosInstall,
  isIosSafari,
  noteLobbySession,
  shouldShowIosInstallPrompt,
} from "@/lib/pwa/ios-install"

function mem(): Pick<Storage, "getItem" | "setItem"> {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

describe("ios install prompt", () => {
  it("detects iPhone Safari and ignores Chrome and standalone", () => {
    expect(
      isIosSafari({
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
        maxTouchPoints: 5,
        standalone: false,
      }),
    ).toBe(true)
    expect(
      isIosSafari({
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.153 Mobile/15E148 Safari/604.1",
        maxTouchPoints: 5,
        standalone: false,
      }),
    ).toBe(false)
    expect(
      isIosSafari({
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
        maxTouchPoints: 5,
        standalone: true,
      }),
    ).toBe(false)
  })

  it("shows on the second lobby session and stays dismissed", () => {
    const local = mem()
    const first = mem()
    const second = mem()
    expect(noteLobbySession(local, first)).toBe(1)
    expect(noteLobbySession(local, first)).toBe(1)
    expect(noteLobbySession(local, second)).toBe(2)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 1, dismissed: false })).toBe(false)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 2, dismissed: false })).toBe(true)
    dismissIosInstall(local)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 4, dismissed: true })).toBe(false)
    expect(shouldShowIosInstallPrompt({ iosSafari: false, visits: 4, dismissed: false })).toBe(false)
  })
})