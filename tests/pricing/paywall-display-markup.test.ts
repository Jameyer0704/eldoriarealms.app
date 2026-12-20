import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("pricing and paywall display", () => {
  it("keeps Compare plans, including Free, outside the collapsed More plans section", () => {
    const client = read("app/pricing/pricing-client.tsx")
    const moreStart = client.indexOf('id="more-plans"')
    expect(moreStart).toBeGreaterThan(-1)
    const moreEnd = client.indexOf("<PricingCompare", moreStart)
    expect(moreEnd).toBeGreaterThan(moreStart)
    const moreBlock = client.slice(moreStart, moreEnd)
    expect(moreBlock).toMatch(/More plans/)
    expect(moreBlock).not.toMatch(/<PricingCompare/)
    expect(client).toMatch(/<PricingCompare model=\{comparison\} interval=\{interval\} \/>/)
    const compare = read("components/marketing/pricing-compare.tsx")
    expect(compare).toMatch(/Compare plans/)
  })

  it("places the required subscription consent boxes above the plan cards", () => {
    const client = read("app/pricing/pricing-client.tsx")
    const consentAt = client.indexOf("Check both agreement boxes to enable the subscription buttons.")
    const cardsAt = client.indexOf("primaryPlans.map")
    expect(consentAt).toBeGreaterThan(-1)
    expect(cardsAt).toBeGreaterThan(-1)
    expect(consentAt).toBeLessThan(cardsAt)
    expect(client).toMatch(/!subTermsChecked \|\| !subUsChecked/)
    expect(client).toMatch(/disabled=\{disabled\}/)
  })

  it("renders the same required one-time consent boxes in the Keepsake section", () => {
    const client = read("app/pricing/pricing-client.tsx")
    const keepsakeStart = client.indexOf('id="keepsakes"')
    expect(keepsakeStart).toBeGreaterThan(-1)
    const keepsakeBlock = client.slice(keepsakeStart, client.indexOf("More plans"))
    expect(keepsakeBlock).toMatch(/<CheckoutDualConsent/)
    expect(keepsakeBlock).toMatch(/subscription=\{false\}/)
    expect(keepsakeBlock).toMatch(/onceTermsChecked/)
    expect(keepsakeBlock).toMatch(/onceUsChecked/)
    expect(keepsakeBlock).toMatch(/!onceTermsChecked \|\| !onceUsChecked/)
    expect(client).toMatch(/ensureOnceConsent/)
    expect(client).toMatch(/Check both purchase agreement boxes before checkout/)
  })

  it("adds the ValidatedHire product line to the site footer", () => {
    const footer = read("components/legal/site-footer.tsx")
    expect(footer).toContain("A ValidatedHire product")
  })

  it("lets an unverified account resend the verification email", () => {
    const client = read("app/account/account-client.tsx")
    expect(client).toMatch(/Resend verification email/)
    expect(client).toMatch(/authClient\.sendVerificationEmail/)
    expect(client).toMatch(/VERIFY_RESEND_COOLDOWN_SEC = 60/)
    expect(client).toMatch(/sessionStorage/)
    expect(client).toMatch(/Verification email sent/)
    expect(client).toMatch(/!emailVerified/)
  })

  it("shows the annual billed price on Account for yearly plans", () => {
    const client = read("app/account/account-client.tsx")
    expect(client).toMatch(/annualPriceUsd/)
    expect(client).toMatch(/accountPlanPriceLabel/)
    expect(client).toMatch(/billingInterval/)
    expect(client).not.toMatch(/\$\{plan\.priceUsd\}\/month/)
    expect(read("lib/billing/account-plan-price.ts")).toMatch(/\/year/)
    const page = read("app/account/page.tsx")
    expect(page).toMatch(/annualPriceUsd/)
    expect(page).toMatch(/isAnnualSubscriptionPlan/)
  })

  it("loads affiliate promo kit plan prices from the server, not client PLANS", () => {
    const card = read("components/affiliates/promo-kit-card.tsx")
    expect(card).not.toMatch(/\bPLANS\b/)
    expect(card).toMatch(/plans:/)
    const page = read("app/affiliates/page.tsx")
    expect(page).toMatch(/listEffectivePlans/)
  })

  it("shows every plan tier in order on the upgrade sheet", () => {
    const src = read("components/billing/turn-upgrade-sheet.tsx")
    expect(src).toMatch(/basic/)
    expect(src).toMatch(/medium/)
    expect(src).toMatch(/advanced/)
    expect(src).toMatch(/max/)
    expect(src).toMatch(/\["basic", "medium", "advanced", "max"\]/)
    expect(src).not.toMatch(/\["basic", "medium", "max"\]/)
  })

  it("keeps the turns pill visible at phone width", () => {
    const pill = read("components/billing/turns-pill.tsx")
    expect(pill).toMatch(/inline-flex/)
    expect(pill).not.toMatch(/hidden sm:inline-flex/)
    expect(pill).toMatch(/min-h-11/)
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/TurnsPill/)
    expect(header).not.toMatch(/hidden sm:inline-flex/)
    expect(header.indexOf('aria-label="Hit points"')).toBeLessThan(header.indexOf("<TurnsPill"))
  })

  it("shows the cheapest unlocking plan price on feature locks", () => {
    const lock = read("components/billing/feature-lock.tsx")
    expect(lock).toMatch(/priceUsd|\/mo/)
    expect(lock).not.toMatch(/mature|nsfw|21\+/i)
    const scene = read("components/scene-image.tsx")
    expect(scene).toMatch(/FeatureLock/)
    const settings = read("components/hud/settings-panel.tsx")
    expect(settings).toMatch(/FeatureLock/)
  })

  it("renders only the current refund policy version", () => {
    const page = read("app/refunds/page.tsx")
    expect(page).toMatch(/ELDORIA_REFUND_VERSION/)
    expect(page).not.toMatch(/ELDORIA_TERMS_VERSION/)
    expect(page).not.toMatch(/renderPublishedLegalMarkdown\("refund-eldoria.md"\)/)
  })

  it("keeps the signed-out subscribe control gated and readable while consent is missing", () => {
    const client = read("app/pricing/pricing-client.tsx")
    expect(client).toMatch(/Sign Up to Subscribe/)
    expect(client).toMatch(/!subTermsChecked \|\| !subUsChecked/)
    expect(client).toMatch(/disabled=\{disabled\}/)
    expect(client).not.toMatch(/<PrimaryAction[^>]*href=/)
    expect(client).toMatch(/disabled:opacity-100/)
    expect(client).toMatch(/disabled:!bg-secondary/)
    expect(client).toMatch(/Check both agreement boxes to enable the subscription buttons\./)
    expect(client).toMatch(/aria-describedby/)
    expect(client).toMatch(/pricing-sub-consent-status/)
  })

  it("gives consent checkboxes 44px tap targets, visible borders, and 14px mobile agreement text", () => {
    const consent = read("components/billing/checkout-dual-consent.tsx")
    expect(consent).toMatch(/size-11/)
    expect(consent).toMatch(/min-h-11/)
    expect(consent).toMatch(/border-\[var\(--el-border-strong\)\]/)
    expect(consent).toMatch(/consentCheckboxClass[\s\S]*size-11/)
    expect(consent).toMatch(/text-sm/)
    expect(consent).toMatch(/sm:text-base/)
    expect(consent).toMatch(/checkoutTermsCheckboxText/)
    expect(consent).toMatch(/CHECKOUT_US_RESIDENT_CHECKBOX_TEXT/)
  })

  it("renders Torchlight, Keepsake packs, and More plans as disclosure cards with chevrons", () => {
    const client = read("app/pricing/pricing-client.tsx")
    expect(client).toMatch(/ChevronDown/)
    expect(client).toMatch(/id="torchlight"/)
    expect(client).toMatch(/id="keepsakes"/)
    expect(client).toMatch(/More plans/)
    expect(client).toMatch(/group-open:rotate-180/)
    expect(client).toMatch(/rounded-2xl border/)
    expect(client).toMatch(/function PricingDisclosure/)
    expect(client).toMatch(/<PricingDisclosure id="torchlight"/)
    expect(client).toMatch(/<PricingDisclosure id="keepsakes"/)
    expect(client).toMatch(/<PricingDisclosure id="more-plans" title="More plans"/)
    const disclosureStart = client.indexOf("function PricingDisclosure")
    const disclosureBlock = client.slice(disclosureStart, client.indexOf("interface PlanView"))
    expect(disclosureBlock).toMatch(/ChevronDown/)
    expect(disclosureBlock).toMatch(/group-open:rotate-180/)
    expect(disclosureBlock).toMatch(/rounded-2xl border/)
  })

  it("shows a 4-column comparison grid at 1024px and keeps Free in the comparison", () => {
    const compare = read("components/marketing/pricing-compare.tsx")
    expect(compare).toMatch(/lg:grid-cols-4/)
    expect(compare).toMatch(/lg:hidden/)
    expect(compare).toMatch(/hidden lg:grid/)
    expect(compare).toMatch(/Compare plans/)
    const faq = read("lib/pricing/faq.ts")
    expect(faq).toMatch(/id: "free"/)
    const client = read("app/pricing/pricing-client.tsx")
    expect(client).toMatch(/lg:max-w-5xl|max-w-5xl/)
  })
})
