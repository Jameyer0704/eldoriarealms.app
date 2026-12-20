import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("email sign-in claims the guest story before navigation", () => {
  it("omits callbackURL on sign-in so Better Auth cannot redirect before the claim", () => {
    const form = fs.readFileSync("components/auth/auth-form.tsx", "utf8")
    const signUp = form.slice(form.indexOf("authClient.signUp.email"), form.indexOf("authClient.signIn.email"))
    const signIn = form.slice(form.indexOf("authClient.signIn.email"), form.indexOf("if (result.error)"))

    expect(signUp).toMatch(/callbackURL:\s*returnPath/)
    expect(signIn).not.toMatch(/callbackURL/)
    const submit = form.slice(form.indexOf("const handleSubmit"))
    expect(submit.indexOf("await claimGuestGames()")).toBeGreaterThan(submit.indexOf("authClient.signIn.email"))
    expect(submit.indexOf("await claimGuestGames()")).toBeLessThan(submit.indexOf("window.location.assign(returnPath)"))
    expect(form).toMatch(/We saved your login, but the guest story is not attached yet\. Try again\./)
    expect(form).toMatch(/setClaimFailed\(true\)/)
  })
})
