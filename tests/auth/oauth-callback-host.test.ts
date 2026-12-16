import { describe, expect, it } from "vitest"
import { oauthCallbackHostRedirect } from "@/lib/auth/oauth-callback-host"

const SILK = "v0-dungeons-and-dragons-game-silk.vercel.app"
const APEX = "eldoriarealms.app"

function cb(host: string, query: string, cookie?: string, method = "GET") {
  return new Request("https://" + host + "/api/auth/callback/google?" + query, {
    method,
    headers: { host, ...(cookie ? { cookie } : {}) },
  })
}

describe("oauthCallbackHostRedirect", () => {
  it("forwards a silk callback with no state cookie to the apex once", () => {
    const next = oauthCallbackHostRedirect(cb(SILK, "code=abc&state=xyz"))
    expect(next?.host).toBe(APEX)
    expect(next?.pathname).toBe("/api/auth/callback/google")
    expect(next?.searchParams.get("code")).toBe("abc")
    expect(next?.searchParams.get("state")).toBe("xyz")
    expect(next?.searchParams.get("state_host_retry")).toBe("1")
  })

  it("leaves a callback that carries its state cookie alone", () => {
    expect(oauthCallbackHostRedirect(cb(SILK, "code=abc&state=xyz", "__Secure-better-auth.state=xyz.sig"))).toBeNull()
    expect(oauthCallbackHostRedirect(cb(APEX, "code=abc&state=xyz", "better-auth.state=xyz.sig"))).toBeNull()
  })

  it("does not forward twice", () => {
    expect(oauthCallbackHostRedirect(cb(APEX, "code=abc&state=xyz&state_host_retry=1"))).toBeNull()
  })

  it("ignores other hosts, paths, and requests without state", () => {
    expect(oauthCallbackHostRedirect(cb("preview-123.vercel.app", "code=abc&state=xyz"))).toBeNull()
    expect(oauthCallbackHostRedirect(cb(SILK, "code=abc"))).toBeNull()
    expect(
      oauthCallbackHostRedirect(new Request("https://" + SILK + "/api/auth/get-session?state=xyz&code=a", { headers: { host: SILK } })),
    ).toBeNull()
  })

  it("forwards provider error callbacks too", () => {
    expect(oauthCallbackHostRedirect(cb(SILK, "error=access_denied&state=xyz"))?.host).toBe(APEX)
  })
})
