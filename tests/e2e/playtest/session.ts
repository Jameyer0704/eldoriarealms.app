import type { Locator, Page, TestInfo } from "@playwright/test"
import { expect, test } from "@playwright/test"
import { IDS } from "./ids"
import { isPhone, personaOf } from "./monitor"

export async function activate(locator: Locator, testInfo: TestInfo) {
  if (isPhone(testInfo)) await locator.tap()
  else await locator.click()
}

export async function firstVisible(page: Page, testId: string, fallback?: Locator) {
  const byId = page.getByTestId(testId)
  if ((await byId.count()) > 0) return byId.first()
  return fallback ?? byId.first()
}

export async function requireIds(page: Page, ids: string[], reason: string) {
  const missing: string[] = []
  for (const id of ids) {
    if ((await page.getByTestId(id).count()) === 0) missing.push(id)
  }
  test.fixme(missing.length > 0, `${reason} Missing data-testid: ${missing.join(", ")}.`)
}

export async function prepareAuth(page: Page, testInfo: TestInfo) {
  const persona = personaOf(testInfo)
  if (persona === "guest") {
    const harness = await page.request.get("/api/dev-harness?as=guest&next=/")
    if (!harness.ok() && harness.status() !== 404) {
      throw new Error(`guest harness reset failed: ${harness.status()}`)
    }
    return
  }

  const email = process.env.ELDORIA_QA_EMAIL?.trim()
  const password = process.env.ELDORIA_QA_PASSWORD?.trim()
  if (email && password) {
    await page.goto("/login")
    await page.locator("#email").fill(email)
    await page.locator("#password").fill(password)
    await page.getByRole("button", { name: /log in|sign in/i }).click()
    await page.waitForURL((url) => !url.pathname.startsWith("/login"))
    return
  }

  const signedIn = await page.request.get("/api/dev-harness?as=signed-in&next=/")
  test.fixme(
    !signedIn.ok(),
    "Signed-in play needs /api/dev-harness (ELDORIA_DEV_HARNESS=1) or ELDORIA_QA_EMAIL + ELDORIA_QA_PASSWORD.",
  )
}

export async function acceptLegalIfNeeded(page: Page, testInfo: TestInfo) {
  const agree = page.getByRole("button", { name: "I agree" })
  const play = page
    .getByTestId(IDS.landingPlay)
    .or(page.getByRole("link", { name: "Play Eldoria" }))
    .or(page.getByRole("button", { name: "Play Eldoria" }))
    .or(page.getByRole("button", { name: "New adventure" }))
    .or(page.getByRole("link", { name: "Continue" }))
  await expect(agree.or(play).first()).toBeVisible({ timeout: 20_000 })
  if (await agree.isVisible().catch(() => false)) {
    await activate(agree, testInfo)
    await expect(agree).toBeHidden({ timeout: 15_000 })
  }
}

export async function startFromLanding(page: Page, testInfo: TestInfo) {
  await prepareAuth(page, testInfo)
  await page.goto("/")
  await acceptLegalIfNeeded(page, testInfo)

  const play = page
    .getByTestId(IDS.landingPlay)
    .or(page.getByRole("link", { name: "Play Eldoria" }))
    .or(page.getByRole("button", { name: "Play Eldoria" }))
  const resume = page.getByRole("link", { name: "Continue", exact: true })
  // Free signed-in accounts keep one saved adventure. Later tests Continue it.
  if (personaOf(testInfo) === "signed-in" && (await resume.isVisible().catch(() => false))) {
    await activate(resume, testInfo)
  } else {
    await expect(play.first()).toBeVisible()
    await activate(play.first(), testInfo)
  }

  if (personaOf(testInfo) === "guest") {
    const gate = page.getByTestId(IDS.guestAgeGate).or(page.getByRole("heading", { name: "Before you play" }))
    await expect(gate.first()).toBeVisible()
    const accept = page.getByTestId(IDS.guestAgeAccept).or(page.locator('input[type="checkbox"]').first())
    await accept.check()
    const cont = page
      .getByTestId(IDS.guestAgeContinue)
      .or(page.getByRole("button", { name: "Continue" }))
    await activate(cont.first(), testInfo)
  }

  await page.waitForURL(/\/game\//, { timeout: 60_000 })

  const heroName = page.getByTestId(IDS.heroName).or(page.locator("#hero-name-start"))
  const opening = playSurface(page)
  await expect(heroName.or(opening).first()).toBeVisible({ timeout: 30_000 })
  if (await heroName.first().isVisible().catch(() => false)) {
    await heroName.first().fill("Mira Vale")
    const quick = page
      .getByTestId(IDS.heroQuickStart)
      .or(page.getByRole("button", { name: "Quick start & play" }))
    await activate(quick.first(), testInfo)
  }
}

function playSurface(page: Page) {
  return page
    .getByTestId(IDS.playOpening)
    .or(page.getByTestId(IDS.locationPlaque))
    .or(page.getByRole("region", { name: /Harbor Docks/i }))
    .or(page.getByRole("status", { name: /Exploring /i }))
    .or(page.getByRole("button", { name: "Walk in scene" }))
}

export async function waitForOpening(page: Page) {
  await expect(playSurface(page).first()).toBeVisible({ timeout: 30_000 })
}

export async function dismissTransientChrome(page: Page) {
  const gotIt = page.getByRole("button", { name: "Got it" })
  try {
    await gotIt.waitFor({ state: "visible", timeout: 2500 })
    await gotIt.click({ timeout: 2000 })
    await gotIt.waitFor({ state: "hidden", timeout: 5000 }).catch(() => undefined)
  } catch {
    // Tutorial chrome is optional.
  }
}

export async function composer(page: Page) {
  const input = page
    .getByTestId(IDS.storyComposerInput)
    .or(page.getByRole("textbox", { name: /Player action|What do you do/i }))
  const send = page
    .getByTestId(IDS.storyComposerSend)
    .or(page.getByRole("button", { name: "Send action" }))
  return { input: input.first(), send: send.first() }
}

async function afterPaint(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )
}

export async function sendFreeAction(page: Page, testInfo: TestInfo, text: string) {
  await dismissTransientChrome(page)
  const { input, send } = await composer(page)
  await expect(input).toBeVisible()
  await expect(input).toBeEnabled()
  await input.fill(text)
  await expect(input).toHaveValue(text)
  await expect(send).toBeEnabled()
  // GameBoard copies the composer into a ref in an effect. A click in the same
  // frame as the enable can read an empty ref and drop the turn.
  await afterPaint(page)
  await activate(send, testInfo)
  try {
    await expect(input).toHaveValue("", { timeout: 3000 })
  } catch {
    await afterPaint(page)
    await activate(send, testInfo)
    await expect(input).toHaveValue("", { timeout: 5000 })
  }
}

export async function waitForNarrationSettled(page: Page) {
  const { input } = await composer(page)
  await expect(input).toBeEnabled({ timeout: 30_000 })
  await expect(page.getByText(/Waiting for the narrator|Turn unconfirmed/i)).toHaveCount(0, {
    timeout: 30_000,
  })
}

export async function currentLocationText(page: Page) {
  const plaque = page.getByTestId(IDS.locationPlaque)
  if ((await plaque.count()) > 0) return (await plaque.first().innerText()).trim()
  const header = page.getByText(/Harbor Docks|Salt Market|Maren Manor|Lantern/i).first()
  return ((await header.innerText().catch(() => "")) || "").trim()
}

export async function currentQuestStep(page: Page) {
  const step = page.getByTestId(IDS.questStep)
  if ((await step.count()) > 0) {
    return (
      (await step.first().getAttribute("data-step-id")) ||
      (await step.first().innerText())
    ).trim()
  }
  const glance = page.getByText(/The Names That Fade/i).first()
  return ((await glance.innerText().catch(() => "")) || "").trim()
}
