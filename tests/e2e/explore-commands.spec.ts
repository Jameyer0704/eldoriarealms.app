import { expect, test } from "./local"

test.use({ hasTouch: true })

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort()
    if (url.pathname.startsWith("/api/") || request.method() !== "GET")
      return route.fulfill({ status: 404 })
    return route.continue()
  })
})

for (const desktop of [true, false]) {
  test(
    "Explore menu, focus, and matching typed target " + (desktop ? "desktop" : "mobile"),
    async ({ page }) => {
      if (desktop) await page.setViewportSize({ width: 1360, height: 820 })
      const sent: {
        action: string
        exploreAction?: { action: { source: string; verb: string; target: unknown } }
      }[] = []
      await page.route("**/api/dm/stream", (route) => {
        sent.push(route.request().postDataJSON())
        return route.fulfill({
          contentType: "text/event-stream",
          body: 'data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n',
        })
      })
      await page.goto("/dev/thread-preview?panel=explore")
      const input = page.getByRole("textbox", { name: "Player action" })
      await expect(input).toBeVisible()
      const scene = page.getByRole("region", { name: /^harbor docks$/i })
      const actor = scene.getByRole("button", { name: /Ysra Venn/ })
      await scene.getByRole("button", { name: "Read", exact: true }).click()
      await actor.press("Enter")
      const talk = page.getByRole("menuitem", { name: "Talk", exact: true })
      await expect(talk).toBeFocused()
      await expect(talk).toBeInViewport()
      await talk.press("End")
      await expect(page.getByRole("menuitem", { name: "Steal" })).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(actor).toBeFocused()
      if (desktop) {
        await actor.click()
        await talk.click()
      } else {
        await actor.tap()
        await talk.tap()
      }
      await expect.poll(() => sent.length).toBe(1)
      await expect(input).toBeEnabled()
      await input.fill("talk to Ysra")
      await input.press("Enter")
      await expect.poll(() => sent.length).toBe(2)
      for (const [index, turn] of sent.entries()) {
        expect(turn.action).toBe("I talk to Ysra Venn.")
        expect(turn.exploreAction).not.toHaveProperty("exploreState.shops")
        expect(turn.exploreAction).not.toHaveProperty("exploreState.takenLoot")
        expect(turn.exploreAction).not.toHaveProperty("conditionContext")
        expect(turn.exploreAction?.action).toMatchObject({
          source: index ? "typed" : "radial",
          verb: "talk",
          target: { kind: "npc", id: "hs-npc-ysra-venn" },
        })
      }
      await page.getByRole("button", { name: "Retry action" }).click()
      await expect.poll(() => sent.length).toBe(3)
      expect(sent[2]?.exploreAction?.action).toEqual(sent[1]?.exploreAction?.action)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        desktop ? 1360 : 360,
      )
    },
  )
}

test("map commands stay local and an offered choice submits once", async ({ page }) => {
  const sent: string[] = []
  await page.route("**/api/dm/stream", (route) => {
    sent.push(route.request().postDataJSON().action)
    return route.fulfill({
      contentType: "text/event-stream",
      body: 'data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n',
    })
  })
  await page.goto("/dev/thread-preview?panel=explore")
  const input = page.getByRole("textbox", { name: "Player action" })
  await input.fill("map")
  await input.press("Enter")
  const map = page.getByRole("dialog", { name: "World Map" })
  await expect(map).toBeVisible()
  const close = map.getByRole("button", { name: /^(Close|Close panel)$/ })
  await expect(close).toHaveCount(1)
  await expect(close).toHaveAccessibleName("Close panel")
  const bounds = await close.boundingBox()
  expect(bounds?.width).toBeGreaterThanOrEqual(44)
  expect(bounds?.height).toBeGreaterThanOrEqual(44)
  await close.click({ trial: true })
  const markers = map.getByRole("group", { name: "Region map" }).getByRole("button")
  expect(await markers.count()).toBeGreaterThan(2)
  for (const marker of await markers.all()) {
    await marker.tap({ timeout: 3000 })
    await expect(marker).toHaveAttribute("aria-pressed", "true")
  }
  const command = map.getByRole("textbox", { name: "Map command" })
  await command.fill("select Moon Garden")
  await command.press("Enter")
  await expect(map.getByRole("button", { name: /^Moon Garden/ }).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await command.fill("landmarks")
  await command.press("Enter")
  const landmarks = map.getByRole("textbox", { name: "Landmark command" })
  await expect(landmarks).toBeFocused()
  await landmarks.press("Escape")
  await expect(input).toBeFocused()
  await input.fill("/unknown")
  await input.press("Enter")
  await expect(input).toHaveValue("/unknown")
  expect(sent).toEqual([])
  await input.fill("choose 2")
  await page.getByRole("button", { name: "Send action", exact: true }).click()
  await expect.poll(() => sent).toEqual(["Offer her your coat"])
})

test("quest map and world map have distinct commands, and closing either returns to the story", async ({
  page,
}) => {
  await page.goto("/dev/thread-preview?panel=explore")
  const input = page.getByRole("textbox", { name: "Player action" })
  const map = page.getByRole("textbox", { name: "Map command" })
  const quest = page.getByRole("textbox", { name: "Explore Tideglass" })
  await input.fill("world map")
  await input.press("Enter")
  await map.fill("close map")
  await map.press("Enter")
  await expect(input).toBeFocused()
  await input.fill("quest map")
  await input.press("Enter")
  await expect(quest).toBeVisible()
  await quest.fill("Return to AI story")
  await quest.press("Enter")
  await expect(input).toHaveValue("")
  await page.getByRole("button", { name: /PG-13 · Options/ }).tap()
  const travel = page.getByRole("button", { name: "Map", exact: true })
  await travel.tap()
  await expect(map).toBeVisible()
  await page.getByRole("button", { name: "Close panel", exact: true }).tap()
  await expect(travel).toBeFocused()
  await page.getByRole("button", { name: "Quest map", exact: true }).tap()
  await expect(quest).toBeVisible()
  await page.getByRole("button", { name: "Return to AI story" }).tap()
  await expect(input).toHaveValue("")
})

test("Tideglass map controls are reachable by command in both layouts", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 820 })
  await page.goto("/dev/tideglass-preview")
  const command = page.getByRole("textbox", { name: "Explore Tideglass" })
  for (const label of ["Fold map", "Show map"]) {
    await command.fill(label)
    await command.press("Enter")
    await expect(page.getByRole("button", { name: label, exact: true })).toHaveCount(0)
    await expect(command).toBeFocused()
  }
  await command.fill("go to the bar")
  await command.press("Enter")
  const routes = page.getByText("Explore the harbor map")
  await expect(routes).toBeVisible()
  for (const [label, open] of [
    ["Explore the harbor map", true],
    ["fold map", false],
  ] as const) {
    await command.fill(label)
    await command.press("Enter")
    await expect(routes.locator("..")).toHaveJSProperty("open", open)
  }
})

test("typed meetings show only that speaker’s choices, restore focus and follow the map prompt", async ({
  page,
}) => {
  await page.goto("/dev/tideglass-preview")
  const command = page.getByRole("textbox", { name: "Explore Tideglass" })
  const meet = async (text: string) => {
    await command.fill(text)
    await command.press("Enter")
  }
  await meet("Talk to Orren Vale")
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("heading", { name: /Orren Vale/ })).toBeFocused()
  const reply = dialog.getByRole("textbox", { name: "Dialogue command" })
  await reply.fill("Cast off with Ysra")
  await reply.press("Enter")
  await expect(dialog.getByRole("alert")).toBeVisible()
  await reply.fill("Back")
  await reply.press("Enter")
  await expect(command).toBeFocused()
  await meet("Travel to Tide Observatory")
  await expect(dialog.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
  await reply.fill("choose 2")
  await reply.press("Enter")
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Tide Observatory", exact: true })).toBeFocused()
  expect(
    await page.evaluate(() => JSON.parse(sessionStorage.getItem("dev-tideglass-fixture")!).moves),
  ).toEqual(["writ"])
})

test("the local chart and Explore stay reachable, and prepared travel stays editable", async ({
  page,
}) => {
  const sent: string[] = []
  await page.route("**/api/dm/stream", (route) => {
    sent.push(route.request().postDataJSON().action)
    return route.abort()
  })
  await page.goto("/dev/thread-preview?panel=explore")
  const input = page.getByRole("textbox", { name: "Player action" })
  async function submit(text: string) {
    await input.fill(text)
    await input.press("Enter")
  }
  await submit("local map")
  const nearby = page.getByRole("navigation", { name: "Nearby destinations" })
  await expect(nearby).toBeVisible()
  await page.getByRole("button", { name: "All regions" }).tap()
  await expect(page.getByRole("navigation", { name: "Regions of Eldoria" })).toBeVisible()
  await submit("Local map")
  await expect(nearby).toBeVisible()
  await submit("Explore")
  await expect(page.getByRole("region", { name: /^harbor docks$/i })).toBeVisible()
  await submit("map")
  const prepare = page.getByRole("textbox", { name: "Prepare a route" })
  await prepare.fill("Tower")
  await prepare.press("Enter")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("I set out for Tide Observatory.")
  expect(sent).toEqual([])
})

test("mobile combat shows the controls and keeps local turns out of the story", async ({
  page,
}) => {
  const sent: string[] = []
  await page.route("**/api/dm/stream", (route) => {
    sent.push(route.request().postDataJSON().action)
    return route.abort()
  })
  await page.goto("/dev/thread-preview?panel=explore")
  const input = page.getByRole("textbox", { name: "Player action" })
  async function submit(text: string) {
    await input.fill(text)
    await input.press("Enter")
  }
  await submit("Attack Dock thug")
  const battle = page.getByRole("region", { name: "Combat", exact: true })
  await expect(battle).toBeFocused()
  const end = battle.getByRole("button", { name: "End turn" })
  await expect(end).toBeEnabled()
  await expect(end).toBeInViewport({ ratio: 1 })
  await submit("Talk")
  await expect(battle.getByRole("status").first()).toContainText("Try to talk them down")
  await battle.getByRole("button", { name: "Dash" }).tap()
  await expect(battle.getByRole("button", { name: "Attack" })).toBeDisabled()
  await submit("End turn")
  const attack = battle.getByRole("button", { name: "Attack" })
  await expect(attack).toBeEnabled()
  await attack.focus()
  await page.keyboard.press("End")
  await expect(end).toBeFocused()
  await submit("Open satchel")
  await expect(page.getByRole("region", { name: "Satchel" })).toBeVisible()
  await page.getByRole("button", { name: /Satchel/ }).tap()
  expect(sent).toEqual([])
})

test("a keyboard player can open a saved letter and draft a reply without sending it", async ({
  page,
}) => {
  const turns: string[] = []
  await page.route("**/api/dm/stream", (route) => {
    turns.push(route.request().method())
    return route.abort()
  })
  await page.goto("/dev/thread-preview")
  const field = page.getByRole("textbox", { name: "Player action" })
  await field.fill("Tideglass journal")
  await field.press("Enter")
  const journal = page.getByRole("textbox", { name: "Journal command" })
  await expect(journal).toBeVisible()
  await journal.fill("Letter from Orren Vale")
  await journal.press("Enter")
  await expect(page.getByRole("button", { name: /Draft a reply/ })).toBeVisible()
  await journal.fill("Draft a reply")
  await journal.press("Enter")
  await expect(field).toBeFocused()
  await expect(field).toHaveValue(/original tide tables/)
  expect(turns).toEqual([])
})

test("desktop saved-adventure help is visible and restores focus on dismissal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 720 })
  const hydrationErrors: string[] = []
  page.on("pageerror", (error) => {
    if (/hydrat/i.test(error.message)) hydrationErrors.push(error.message)
  })
  await page.route("**/*", (route) => {
    // The signed-in lobby is simulated. Do not follow or prefetch any account links.
    const url = new URL(route.request().url())
    if (
      url.pathname.startsWith("/dev/") ||
      url.pathname.startsWith("/_next/") ||
      url.pathname.startsWith("/images/")
    )
      return route.fallback()
    return route.abort()
  })
  await page.goto("/dev/thread-preview?panel=lobby")
  const options = page.getByRole("button", { name: "Saved adventures & options" })
  await options.click()
  const trigger = page.getByRole("button", { name: "How this works" })
  const card = page.getByRole("region", { name: "Start on a choice" })
  for (const keyboard of [false, true]) {
    if (keyboard) await trigger.press("Enter")
    else await trigger.click()
    await expect(card).toBeFocused()
    await expect(card).toBeInViewport({ ratio: 1 })
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const dismiss = card.getByRole("button", { name: "Got it" })
    if (keyboard) {
      await page.keyboard.press("Tab")
      await expect(dismiss).toBeFocused()
      await dismiss.press("Space")
    } else {
      await dismiss.click()
    }
    await expect(card).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(trigger).toBeInViewport()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  }
  await page.keyboard.press("Escape")
  await expect(options).toBeFocused()
  await expect(options).toHaveAttribute("aria-expanded", "false")
  expect(hydrationErrors).toEqual([])
})

test.describe("suggested travel", () => {
  const plan = "Plan travel to Emberforge — Ironspire"
  const stay = { name: "Stay", exact: true }
  const entry = "/dev/thread-preview?panel=explore&destination=ironspire-heist"

  test("Stay and dialogue tone changes keep focus without sending a turn", async ({ page }) => {
    const sent: string[] = []
    await page.route("**/api/dm/stream", (route) => {
      sent.push(route.request().postDataJSON().action)
      return route.abort()
    })
    await page.goto(entry)
    const field = page.getByRole("textbox", { name: "Player action" })
    async function submit(text: string) {
      await field.fill(text)
      await field.press("Enter")
    }
    await expect(page.getByRole("button", stay)).toBeVisible()
    await submit("Stay")
    await expect(page.getByRole("button", stay)).toHaveCount(0)
    await expect(field).toBeFocused()
    await submit("Options")
    const bold = page.getByRole("button", { name: "Bold", exact: true })
    await bold.tap()
    await submit("Options")
    await expect(bold).toHaveAttribute("aria-pressed", "true")
    await submit("Bold")
    await submit("Options")
    await expect(bold).toHaveAttribute("aria-pressed", "false")
    await expect(field).toBeFocused()
    expect(sent).toEqual([])
  })

  for (const input of ["command", "tap"]) {
    test(input + " prepares the same editable route", async ({ page }) => {
      const sent: string[] = []
      await page.route("**/api/dm/stream", (route) => {
        sent.push(route.request().postDataJSON().action)
        return route.abort()
      })
      await page.goto(entry)
      const field = page.getByRole("textbox", { name: "Player action" })
      const travel = page.getByRole("button", { name: plan })
      await expect(travel).toBeVisible()
      if (input === "command") {
        await field.fill(plan)
        await field.press("Enter")
      } else {
        await travel.tap()
      }
      await expect(field).toBeFocused()
      await expect(field).toHaveValue("I travel to Emberforge — Ironspire")
      await expect(page.getByRole("button", stay)).toHaveCount(0)
      expect(sent).toEqual([])
    })
  }
})
