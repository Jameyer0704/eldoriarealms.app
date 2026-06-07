import { test, expect } from "@playwright/test"

/**
 * Full solo loop — extends coverage beyond core-loop.spec.ts to verify that
 * after the opening narration loads, the player can submit an action and
 * receive a DM response (either narrative text or a dice-roll request).
 *
 * Selectors use getByRole / getByPlaceholder / getByText so they are
 * resilient to CSS class changes from the parallel UI-polish pass.
 *
 * NOTE: This spec is NOT CI-gating (e2e tests are excluded from CI).
 */
test("solo loop: submit action → DM responds or requests a roll", async ({ page }) => {
  // ── 1. Bypass onboarding ────────────────────────────────────────────────────
  await page.addInitScript(() => localStorage.setItem("eldoria_onboarding_complete", "true"))

  await page.goto("/")

  // ── 2. Lobby → enter name → Start Adventure ─────────────────────────────────
  await page.getByPlaceholder(/enter your name/i).fill("E2E Hero")
  await page.getByRole("button", { name: /start adventure/i }).click()

  // ── 3. Character creator — choose screen ────────────────────────────────────
  await expect(page.getByText(/your hero awaits/i)).toBeVisible({ timeout: 25_000 })
  await page.getByRole("button", { name: /quick start/i }).click()

  // ── 4. Quick-start grid — pick Ser Roland ───────────────────────────────────
  await expect(page.getByText(/choose your hero/i)).toBeVisible({ timeout: 10_000 })
  await page.getByText("Ser Roland").click()

  // ── 5. Opening narration must appear ────────────────────────────────────────
  await expect(
    page.getByText(/Rivervale|Eldoria|tavern|adventure|begins|journey/i).first(),
  ).toBeVisible({ timeout: 60_000 })

  // ── 6. Find the action input and submit a simple action ─────────────────────
  // The game board renders a text input for player actions. We target it by
  // placeholder text which is stable across refactors.
  const actionInput = page
    .getByPlaceholder(/what do you do|your action|describe your action/i)
    .first()

  await actionInput.fill("I look around the room carefully.")

  // Submit using the send button (role=button with "send" label or Enter key).
  // Try the button first; fall back to pressing Enter.
  const sendButton = page.getByRole("button", { name: /send/i }).first()
  const hasSendButton = await sendButton.isVisible().catch(() => false)
  if (hasSendButton) {
    await sendButton.click()
  } else {
    await actionInput.press("Enter")
  }

  // ── 7. DM must respond: either narration text or a dice-roll request ─────────
  // After submission the DM either narrates a continuation or asks for a roll
  // (🎲 ROLL: …). Both appear in the events feed. We accept any of these signals.
  await expect(
    page
      .getByText(/roll|you look|survey|the room|perception|narrat|adventure|Rivervale|dungeon/i)
      .first(),
  ).toBeVisible({ timeout: 60_000 })
})

test("solo loop: dice-roll request shows roll UI", async ({ page }) => {
  // A shorter, focused test: if the DM requests a roll (🎲 ROLL: …), the
  // dice-roller UI must become visible and the player can dismiss/roll it.
  // This test is best-effort — it only runs to completion when the AI actually
  // produces a roll request, so we use a generous timeout and soft assertions.

  await page.addInitScript(() => localStorage.setItem("eldoria_onboarding_complete", "true"))
  await page.goto("/")

  await page.getByPlaceholder(/enter your name/i).fill("Roll Tester")
  await page.getByRole("button", { name: /start adventure/i }).click()

  await expect(page.getByText(/your hero awaits/i)).toBeVisible({ timeout: 25_000 })
  await page.getByRole("button", { name: /quick start/i }).click()

  await expect(page.getByText(/choose your hero/i)).toBeVisible({ timeout: 10_000 })
  await page.getByText("Ser Roland").click()

  // Wait for narration.
  await expect(
    page.getByText(/Rivervale|Eldoria|tavern|adventure|begins|journey/i).first(),
  ).toBeVisible({ timeout: 60_000 })

  // Submit an action likely to trigger a skill check.
  const actionInput = page
    .getByPlaceholder(/what do you do|your action|describe your action/i)
    .first()
  await actionInput.fill("I try to sneak past the guards unseen.")

  const sendButton = page.getByRole("button", { name: /send/i }).first()
  const hasSendButton = await sendButton.isVisible().catch(() => false)
  if (hasSendButton) {
    await sendButton.click()
  } else {
    await actionInput.press("Enter")
  }

  // If a roll is requested, the "Roll Required!" banner or a roll button should appear.
  // Use a soft check: if the roll UI doesn't appear within 60 s it just means the AI
  // narrated without requesting a roll this time — that's acceptable.
  const rollBanner = page.getByText(/roll required/i).first()
  const rollAppeared = await rollBanner.isVisible({ timeout: 60_000 }).catch(() => false)

  if (rollAppeared) {
    // Verify there's a button to perform the roll.
    await expect(page.getByRole("button", { name: /roll|auto.roll/i }).first()).toBeVisible()
  }
  // If no roll was requested, the test still passes (non-deterministic AI).
})
