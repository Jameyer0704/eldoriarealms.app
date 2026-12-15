// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { TurnUpgradeSheet } from "@/components/billing/turn-upgrade-sheet"

vi.mock("@stripe/stripe-js", () => ({ loadStripe: async () => ({}) }))
vi.mock("@stripe/react-stripe-js", () => ({
  EmbeddedCheckoutProvider: ({ children }: React.PropsWithChildren) => children,
  EmbeddedCheckout: () => "Synthetic checkout",
}))
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children, open }: React.PropsWithChildren<{ open: boolean }>) => open ? children : null,
  SheetContent: "div", SheetHeader: "div", SheetTitle: "h2", SheetDescription: "p",
}))
vi.mock("@/components/growth/invite-friend-card", () => ({ InviteFriendCard: () => null }))
vi.mock("@/lib/growth/funnel-client", () => ({ trackFunnel: vi.fn() }))

let root: ReturnType<typeof createRoot>
const destination = "http://127.0.0.1:3100/game/fixture"
const checkout = () => Response.json({ clientSecret: "fixture-only", publishableKey: "offline" })
const settled = () => Response.json({ ready: true, credits: 10, tier: "free" })
async function mount() {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const request = vi.fn()
  vi.stubGlobal("fetch", request)
  const onFulfillment = vi.fn()
  const onOpenChange = vi.fn()
  root = createRoot(document.body.appendChild(document.createElement("div")))
  const render = (open: boolean) => React.act(async () => {
    root.render(React.createElement(TurnUpgradeSheet, {
      open, onOpenChange, returnUrl: destination, onFulfillment, plans: [],
      pack: { name: "Turns", turns: 10, priceUsd: 1, blurb: "Fixture", checkoutReady: true },
      baselineCredits: 0, baselineTier: "free", remaining: 0, window: "day", usPurchasesAllowed: true,
    }))
  })
  await render(true)
  const add = Array.from(document.querySelectorAll("button")).find(b => b.textContent === "Add 10 turns")!
  const boxes = document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')
  expect(add.disabled).toBe(true)
  await React.act(async () => boxes[0].click())
  expect(add.disabled).toBe(true)
  await React.act(async () => boxes[1].click())
  expect(add.disabled).toBe(false)
  expect(request).not.toHaveBeenCalled()
  return { request, render, onFulfillment, onOpenChange, buy: () => React.act(async () => add.click()) }
}

afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

it("keeps the current adventure as the return destination and explains a checkout outage", async () => {
  const { request, buy, onFulfillment } = await mount()
  request.mockResolvedValueOnce(Response.json({}, { status: 503 }))
  await buy()
  expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
    kind: "pack", returnUrl: destination, consentTerms: true, consentUsResident: true,
  })
  expect(onFulfillment).not.toHaveBeenCalled()
  expect(document.querySelector('[role="alert"]')?.textContent).toMatch(/couldn’t open checkout/i)
})

it("does not replay a pending adventure turn after checkout was dismissed", async () => {
  const { request, buy, render, onFulfillment } = await mount()
  let respond!: (response: Response) => void
  const delayed = new Promise<Response>(resolve => { respond = resolve })
  request.mockResolvedValueOnce(checkout()).mockReturnValueOnce(delayed)
  await buy()
  expect(onFulfillment).not.toHaveBeenCalled()
  await render(false)
  await React.act(async () => respond(settled()))
  expect(onFulfillment).not.toHaveBeenCalled()
})

it("lets the player recheck a failed status read without creating a second checkout", async () => {
  const { request, buy, onFulfillment, onOpenChange } = await mount()
  request.mockResolvedValueOnce(checkout())
    .mockResolvedValueOnce(Response.json({ ready: true }, { status: 503 }))
    .mockResolvedValueOnce(settled())
  await buy()
  expect(onFulfillment).not.toHaveBeenCalled()
  const retry = Array.from(document.querySelectorAll("button")).find(b => b.textContent === "Check again")
  expect(retry).toBeDefined()
  await React.act(async () => retry!.click())
  expect(request.mock.calls.filter(([url]) => url === "/api/billing/checkout-session")).toHaveLength(1)
  expect(onFulfillment).toHaveBeenCalledTimes(1)
  expect(onOpenChange).toHaveBeenCalledWith(false)
})
