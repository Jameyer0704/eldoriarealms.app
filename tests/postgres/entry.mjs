import assert from "node:assert/strict"
import { checkMarket } from "./market-check.mjs"
import { fork } from "node:child_process"
import { once } from "node:events"
import { randomBytes } from "node:crypto"
import { existsSync } from "node:fs"
import { chromium, expect } from "@playwright/test"
import * as schema from "../../lib/db/schema.ts"
import { openLocalCluster, freePort } from "./native-cluster.mjs"
import { createTables } from "./table-definitions.mjs"

for (const file of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  assert(!existsSync(file), "Use a checkout without Next environment files")
}
assert(existsSync(".next/BUILD_ID"), "Build the isolated application first")
const checkMail = process.argv.includes("--mail-check")
const interrupt = process.argv.includes("--interrupt")
const interruptReply = interrupt || process.argv.includes("--interrupt-reply")
const port = await freePort()
const origin = `http://127.0.0.1:${port}`
const cluster = await openLocalCluster({ browser: true })
let app
let browser
let page
const errors = []
// Report only known error categories, never the underlying request or identity.
function classify(value) {
  if (value === "Connection closed.") return "Connection closed."
  return (
    value.match(
      /failed to fetch|fetch failed|load failed|networkerror|terminated|aborted|cancelled|invalid state|closed|cannot read properties|is not a function|is not iterable|invalid url|failed to construct|signal is aborted/i,
    )?.[0] ?? "unknown"
  )
}
let stage = "tables"
const check = (name) => {
  stage = name
  console.log("Checking", name)
}
try {
  await createTables(cluster, [
    schema.user,
    schema.session,
    schema.account,
    schema.verification,
    schema.subscription,
    schema.gameSessions,
    schema.players,
    schema.inventory,
    schema.gameEvents,
    schema.gameEngineOutputs,
    schema.billingEvents,
    schema.aiAuditLog,
    schema.generatedArt,
    schema.playerKeepsakes,
    schema.rateLimits,
    schema.sessionInvites,
  ])
  await cluster.exec("CREATE UNIQUE INDEX fixture_limits ON rate_limits(key, window_start)")
  await cluster.exec("CREATE UNIQUE INDEX fixture_player ON players(session_id, user_id)")
  check("loopback application")
  const os = Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      /^(SystemRoot|windir|ComSpec|TEMP|TMP|PATH|USERPROFILE|APPDATA|LOCALAPPDATA|TZ)$/i.test(key),
    ),
  )
  const flags = checkMail ? ["--mail-check"] : []
  app = fork(new URL("./journey-server.mjs", import.meta.url), flags, {
    env: {
      ...os,
      PORT: String(port),
      HOLD_TURN: interruptReply ? "yes" : "no",
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      DATABASE_URL: cluster.appUrl(),
    },
    silent: true,
    windowsHide: true,
    execArgv: [],
  })
  app.stdout.resume()
  app.stderr.on("data", (chunk) => {
    const category = String(chunk).match(
      /(?:relation "[a-z_]+" does not exist|[a-z_]+_failed|[A-Z_]{3,}_ERROR|TypeError|SyntaxError|ECONNREFUSED|duplicate key|invalid input syntax|not-null constraint|too many clients)/i,
    )
    if (category)
      errors.push("Server · " + stage + " · " + category[0] + " · " + classify(String(chunk)))
  })
  const [ready] = await Promise.race([
    once(app, "message", { signal: AbortSignal.timeout(25000) }),
    once(app, "exit"),
  ])
  assert.equal(ready, "ready")
  browser = await chromium.launch()
  async function phone(touch) {
    const page = await browser.newPage({
      viewport: { width: 360, height: 780 },
      hasTouch: touch,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    })
    page.setDefaultTimeout(9000)
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    )
    await page.route("**/api/art/**", (route) => route.fulfill({ status: 404 }))
    await page.addInitScript((appOrigin) => {
      if (location.origin === appOrigin)
        localStorage.setItem("eldoria_cookie_prefs", JSON.stringify({ v: 1, analytics: false }))
    }, origin)
    // Only counts survive the synthetic navigation. Never log URLs, payloads
    // or headers, even when a stream is interrupted by a document change.
    const inflight = { document: 0, prefetch: 0, rsc: 0, action: 0 }
    const failed = { ...inflight }
    const requests = new WeakMap()
    page.on("request", (request) => {
      const kind = request.resourceType() === "document" ? "document"
        : request.headers()["next-router-prefetch"] ? "prefetch"
        : request.headers()["next-action"] ? "action"
        : request.headers().rsc ? "rsc" : null
      if (!kind) return
      requests.set(request, kind)
      inflight[kind]++
    })
    for (const event of ["requestfinished", "requestfailed"]) {
      page.on(event, (request) => {
        const kind = requests.get(request)
        if (!kind) return
        inflight[kind]--
        if (event === "requestfailed") failed[kind]++
        requests.delete(request)
      })
    }
    page.on("pageerror", (error) => {
      errors.push("Browser · " + stage + " · " + error.name + " · " + classify(error.message))
      console.error("Synthetic request counts", JSON.stringify({ inflight, failed }))
    })
    page.on("response", (r) => {
      if (r.status() >= 400 && !r.url().includes("/api/art/")) errors.push("HTTP " + r.status())
    })
    return page
  }
  const mailbox = new Map()
  if (checkMail) {
    app.on("message", (message) => {
      if (message?.kind === "fixture-mail") mailbox.set(message.subject, message.html)
    })
  }
  async function openMail(subject, label) {
    await expect.poll(() => mailbox.has(subject)).toBe(true)
    const inbox = await phone(false)
    await inbox.setContent(mailbox.get(subject))
    mailbox.delete(subject)
    const action = inbox.getByRole("link", { name: label, exact: true })
    // Inspect only the host boundary. Never print or persist the action URL.
    assert(await action.evaluate((node, base) => node.origin === base, origin))
    await action.press("Enter")
    return inbox
  }
  check("underage rejection in a separate browser context")
  const denied = await phone(false)
  await denied.goto(origin + "/signup")
  await denied.locator("#dob").fill("2020-01-01")
  await denied.getByRole("button", { name: "Continue" }).press("Enter")
  await expect(denied.getByRole("heading", { name: "Age requirement" })).toBeVisible()
  assert.equal(await denied.locator("#email").count(), 0)
  assert.equal((await cluster.exec('SELECT count(*)::int AS n FROM "user"')).rows[0].n, 0)
  await denied.context().close()
  check("home to signup")
  let password = randomBytes(20).toString("hex")
  page = await phone(true)
  const button = (name) => page.getByRole("button", { name })
  const link = (name) => page.getByRole("link", { name })
  const tap = (name) => button(name).tap()
  const fits = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 360))
  await page.goto(origin)
  await fits()
  await link("Play Tideglass").press("Enter")
  await page.locator("#dob").fill("1990-05-17")
  await tap("Continue")
  check("synthetic signup and legal acceptance")
  await fits()
  await page.locator("#name").fill("Mira")
  await page.locator("#email").fill("mira@example.test")
  await page.locator("#password").fill(password)
  await page.locator("#legal-terms").press("Space")
  await tap("Create account")
  await page.waitForURL(origin + "/?scenario=sunken-court")
  await expect(button("Begin Tideglass")).toBeVisible()
  const account = await cluster.exec(
    'SELECT count(*)::int AS n FROM "user" WHERE "dateOfBirth" IS NOT NULL AND "termsAcceptedAt" IS NOT NULL',
  )
  assert.equal(account.rows[0].n, 1)
  if (checkMail) {
    check("verify synthetic signup from a fresh phone inbox")
    const verified = async () =>
      (await cluster.exec('SELECT "emailVerified" AS confirmed FROM "user"')).rows[0].confirmed
    assert.equal(await verified(), false)
    const inbox = await openMail("Verify your Eldoria email", "Verify email")
    await expect.poll(verified).toBe(true)
    await inbox.waitForURL((url) => url.origin === origin && !url.pathname.startsWith("/api/"))
    await inbox.context().close()
  }
  const capture = async (name) => {
    if (process.argv.includes("--capture-opening")) {
      await page.screenshot({ path: "test-results/first-" + name + ".png", fullPage: true })
    }
  }
  check("hero preset")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(button("Begin Tideglass")).toBeInViewport()
  await fits()
  await capture("welcome")
  await tap("Begin Tideglass")
  await expect(button("Begin at Lantern Quay")).toBeDisabled()
  await page.getByLabel("Hero name").fill("Mira Vale")
  await expect(button("Begin at Lantern Quay")).toBeInViewport()
  await capture("quick-hero")
  const identity = page.locator("summary").filter({ hasText: "Edit identity" })
  await identity.press("Enter")
  const option = (name) => page.getByRole("radio", { name, exact: true })
  await option("Nonbinary").press("Space")
  await expect(option("they/them")).toBeChecked()
  await option("she/her").press("Space")
  await option("Man").press("Space")
  await expect(option("she/her")).toBeChecked()
  await option("Woman").press("Space")
  await fits()
  await identity.press("Space")
  await expect(page.getByLabel("Hero name")).toHaveValue("Mira Vale")
  const savedSprite = async () => {
    const traveler = page.locator("[data-traveler]")
    await expect(traveler).toHaveAttribute("data-traveler", "332232221132")
    await expect(traveler).toHaveAttribute("data-ancestry", "tiefling")
    await expect(traveler.locator("svg")).toBeVisible()
  }
  if (!interrupt) {
    check("independent class, ancestry and twelve appearance controls")
    const section = (text) => page.locator("summary").filter({ hasText: text }).first()
    await section("Change appearance").press("Enter")
    for (const label of ["Deep brown skin", "Silver hair", "Amber cloak"])
      await option(label).press("Space")
    for (const [title, fields] of [
      ["Build and hairstyle", [["Build", "Soft"], ["Hairstyle", "Wild curls"]]],
      ["Eyes and brows", [["Eye shape", "Upturned"], ["Eye color", "Violet"], ["Brows", "Arched"]]],
      ["Features and accessories", [["Nose", "High bridge"], ["Marks", "Freckles"], ["Lips", "Deep tint"], ["Accessory", "Circlet"]]],
    ]) {
      await section(title).press("Enter")
      for (const [field, name] of fields) {
        const input = page.getByRole("group", { name: field, exact: true }).getByRole("radio", { name, exact: true })
        await input.press("Space")
        await expect(input).toBeChecked()
      }
      await fits()
    }
    await section("Change appearance").press("Enter")
    await section("Ancestry & class").press("Space")
    await page.getByLabel("Fantasy ancestry").selectOption("tiefling")
    await page.getByLabel("Adventuring class").selectOption("knight")
    await expect(page.getByLabel("Fantasy ancestry")).toHaveValue("tiefling")
    await section("Ancestry & class").press("Space")
    await section("Change appearance").press("Enter")
    await expect(option("Silver hair")).toBeChecked()
    await capture("sprite")
    await section("Change appearance").press("Enter")
  }
  if (interrupt) {
    await button("Customize your hero").press("Enter")
    await expect(button(/Suggested for this tale/)).toHaveAttribute("aria-pressed", "true")
    await expect(button("Next")).toBeInViewport()
    await capture("hero")
    await button(/See all 6 heroes/).press("Enter")
    await expect(button(/Show selected hero/)).toHaveAttribute("aria-expanded", "true")
    await tap(/Suggested for this tale/)
    await tap(/Show selected hero/)
    await tap(/^Next$/)
    await page.getByLabel("Hero name").fill("Mira Vale")
    await fits()
    await button("Review preset and play").press("Enter")
    const opening = page.getByRole("region", { name: "First scene" })
    await expect(opening).toContainText("Mira Vale")
    await expect(opening).toContainText("Line 13")
    const preview = opening.locator("summary").filter({ hasText: "Preview your first choice" })
    await preview.press("Enter")
    await expect(opening.getByText(/Wakeglass/).first()).toBeVisible()
    await expect(opening.locator("dt")).toHaveCount(2)
    await fits()
    await preview.press("Space")
    await expect(opening.locator("dt").first()).toBeHidden()
    await button("Edit identity").press("Enter")
    await expect(page.getByLabel("Hero name")).toHaveValue("Mira Vale")
    await page.getByLabel("Hero name").press("Enter")
    await expect(opening).toBeVisible()
    await fits()
    await capture("review")
  }
  await tap("Begin at Lantern Quay")
  check("first turn freeform composer and narrator mode")
  const compose = page.getByRole("textbox", { name: "Player action" })
  await expect(compose).toBeEditable()
  await expect(button(/^PG-13$/)).toHaveAttribute("aria-pressed", "true")
  await expect(button(/^Quest & map$/)).toBeEnabled()
  await expect(button(/Cast off/)).toHaveCount(0)
  await capture("freeplay")
  if (process.argv.includes("--freeplay")) {
    check("verified synthetic adult opts in, types a new scene, then returns to PG-13")
    await tap(/^Mature · 18\+$/)
    await expect(button(/^Mature · 18\+$/)).toHaveAttribute("aria-pressed", "true")
    await expect(compose).toBeEditable()
    const mode = async () => (await cluster.exec("SELECT content_mode FROM game_sessions")).rows[0].content_mode
    assert.equal(await mode(), "mature")
    await compose.fill("I invite Ysra to watch the meteor shower with me.")
    await compose.press("Shift+Enter")
    await compose.pressSequentially("We watch the sky.")
    await expect(compose).toHaveValue(/me\.\nWe watch/)
    await compose.press("Enter")
    await expect(page.getByText(/first meteor crosses/).first()).toBeVisible({ timeout: 15000 })
    await expect(compose).toBeEditable()
    await expect(page.locator('[data-dance="true"]').first()).toBeVisible()
    await capture("stars")
    await page.reload()
    await expect(page.getByText(/first meteor crosses/).first()).toBeVisible()
    await button(/^Approach & kit/).press("Enter")
    await expect(button(/^Mature · 18\+$/)).toHaveAttribute("aria-pressed", "true")
    await button(/^PG-13$/).press("Enter")
    await expect(button(/^PG-13$/)).toHaveAttribute("aria-pressed", "true")
    assert.equal(await mode(), "standard")
    await button(/^Hide options/).press("Enter")
    await compose.fill("I want to go to the bar")
    await compose.press("Enter")
    await expect(page.getByText(/Miri sets a lantern/).first()).toBeVisible()
    await expect(page.locator('[data-place="tavern"]').first()).toBeVisible()
    await expect(compose).toBeEditable()
    await compose.fill("I ask Miri to name a constellation.")
    await compose.press("Enter")
    await expect(page.getByText(/shape of a heron/).first()).toBeVisible()
    await expect(compose).toBeEditable()
    check("free text combat from confirmed narrator output")
    const scene = page.getByRole("region", { name: "Living scene" })
    assert.equal((await cluster.exec("SELECT location FROM players")).rows[0].location, "The Lantern & Lark")
    await compose.fill("I lift the lantern")
    await compose.press("Enter")
    await expect(scene.getByRole("img", { name: /Tide Queen.*15 of 15 HP/ })).toBeVisible()
    await expect(compose).toBeEditable()
    await compose.fill("I cast a spell of sunlight")
    await compose.press("Enter")
    const queen = scene.getByRole("img", { name: /Tide Queen.*4 of 15 HP/ })
    await expect(queen).toHaveAttribute("data-event", "hit")
    await expect(compose).toBeEditable()
    await capture("queen")
    await page.reload()
    await expect(queen).toBeVisible()
    await expect(scene.locator('[data-place="tavern"]').first()).toBeVisible()
    await tap(/^Quest & map$/)
    await expect(button(/Cast off/)).toBeVisible()
    await tap(/Trust Orren/)
    await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeVisible()
    await tap("Return to AI story")
    await expect(page.getByText(/shape of a heron/).first()).toBeVisible()
    await expect(compose).toBeEditable()
    await expect(page.locator('[data-place="tower"]').first()).toBeVisible()
    await expect(queen).toHaveCount(0)
    await fits()
    assert.deepEqual(errors, [])
  } else {
  await tap(/^Quest & map$/)
  check("first choice, saved scene and d20")
  await expect(page.getByRole("heading", { name: "Lantern Quay" })).toBeFocused()
  await expect(page.getByRole("heading", { name: "Who gets the register?" })).toBeVisible()
  await expect(button(/Trust Orren/)).toContainText("adds 6 to the lens roll")
  await expect(button(/Cast off/)).toContainText("adds 4 to the lens roll")
  await expect(button(/Cast off/)).toBeInViewport()
  if (!interrupt) {
    await savedSprite()
    const role = await cluster.exec("SELECT character_class, character_race FROM players")
    assert.equal(role.rows[0].character_class, "Fighter")
    assert.equal(role.rows[0].character_race, "Tiefling")
  }
  await fits()
  await capture("quay")
  if (!interrupt) {
    check("walk to the bar and resume a server-rolled lantern duel")
    const command = page.getByRole("textbox", { name: "Explore Tideglass" })
    await command.fill("I want to go to the bar")
    await command.press("Enter")
    await expect(page.getByRole("heading", { name: "The Lantern & Lark" })).toBeVisible()
    await tap("Talk to Miri")
    await expect(page.getByText(/Miri turns a silver lantern/)).toBeVisible()
    await capture("tavern")
    await tap(/Challenge the Undertow/)
    await button(/Cast spark/).press("Enter")
    const score = page.getByText(/Your light .*d20 rolled/)
    await expect(score).toBeVisible()
    const savedScore = await score.innerText()
    await capture("duel")
    await page.reload()
    await expect(score).toHaveText(savedScore)
    await tap(/Back to Lantern Quay/)
    await expect(page.getByRole("heading", { name: "Lantern Quay" })).toBeVisible()
  }
  await button(/^Choices$/).press("Enter")
  await expect(button(/Cast off/)).toBeFocused()
  if (interrupt) await tap(/Cast off/)
  else {
    check("walk from a map conversation to the observatory")
    await button("Talk to Ysra").tap()
    const speaker = page.getByRole("dialog", { name: /Ysra Venn/ })
    await expect(speaker).toBeVisible()
    await capture("talk")
    await speaker.getByRole("button", { name: /Cast off/ }).press("Enter")
  }
  await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeFocused()
  await capture("lens")
  await button(/^Journal$/).press("Enter")
  await expect(page.getByRole("heading", { name: "Saved scenes" })).toBeFocused()
  await button(/Lantern Quay/).press("Space")
  await expect(page.getByText(/Twelve lanterns crossed/)).toBeVisible()
  await capture("relic")
  await button(/Lantern Quay/).press("Space")
  const savedLog = page.getByRole("region", { name: "Voyage through Llerivalen" })
  await expect(savedLog).toContainText("You slipped the tide register to Ysra")
  await expect(savedLog).toContainText("trade your Wakeglass")
  await fits()
  await button("Back to choices").tap()
  await expect(button(/Align the tide lens/)).toBeFocused()
  await expect(button(/Align the tide lens/)).toContainText("Roll 9 or higher · 60% chance")
  const help = page.getByText("How does this roll work?")
  await help.press("Enter")
  await expect(page.getByText(/A d20 is a 20-sided die/)).toBeVisible()
  await fits()
  await help.tap()
  await expect(page.getByText(/A d20 is a 20-sided die/)).toBeHidden()
  if (interrupt) {
    check("reload before the roll commits")
    await cluster.exec("BEGIN")
    try {
      await cluster.exec("SELECT id FROM game_sessions FOR UPDATE")
      await button(/Align the tide lens/).press("Enter")
      await expect
        .poll(
          async () =>
            (
              await cluster.exec(
                "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid))) AS waiting",
              )
            ).rows[0].waiting,
        )
        .toBe(true)
      await page.reload()
      await expect(page.getByRole("heading", { name: "Tide Observatory" })).toBeVisible()
    } finally {
      await cluster.exec("ROLLBACK")
    }
    await expect
      .poll(
        async () =>
          (
            await cluster.exec(
              "SELECT story_memory->'tideglass'->>'die' IS NOT NULL AS saved FROM game_sessions",
            )
          ).rows[0].saved,
      )
      .toBe(true)
  } else {
    await button(/Align the tide lens/).press("Enter")
  }
  await expect(button(/Swear a witness pact/)).toBeVisible()
  const snapshot = async () =>
    (await cluster.exec("select story_memory->'tideglass' as tide from game_sessions")).rows[0].tide
  const rolled = await snapshot()
  assert.deepEqual(rolled.moves, ["ferry", "align"])
  assert(rolled.die >= 1 && rolled.die <= 20)
  const math = `${rolled.die >= 9 ? "Success" : "Miss"} · You rolled ${rolled.die} + 4 = ${rolled.die + 4} against 13`
  await expect(page.getByText(math).filter({ visible: true })).toBeVisible()
  await fits()
  check("save, lobby, resume and reload")
  await link("Save & exit").tap()
  await expect(link(/^Continue$/).first()).toBeVisible()
  await expect(page.locator("header").first()).toContainText("Moon Garden")
  await page.context().close()
  if (checkMail) {
    check("request recovery after saving the first court turn")
    page = await phone(true)
    await page.goto(origin + "/forgot-password")
    await page.locator("#email").fill("mira@example.test")
    await tap("Send reset link")
    await expect(page.getByText(/Check your inbox/)).toBeVisible()
    await fits()
    await page.context().close()
    check("choose a new password from the synthetic inbox")
    page = await openMail("Reset your Eldoria password", "Choose a new password")
    await page.waitForURL((url) => url.origin === origin && url.pathname === "/reset-password")
    password = randomBytes(20).toString("hex")
    await page.locator("#password").fill(password)
    await page.locator("#confirm").fill(password)
    await fits()
    await button("Set new password").press("Enter")
    await page.waitForURL(origin + "/login")
    await page.context().close()
  }
  check("second sign-in from a fresh context")
  page = await phone(true)
  await page.goto(origin + "/login?next=" + encodeURIComponent("/?scenario=sunken-court"))
  await page.locator("#email").fill("mira@example.test")
  await page.locator("#password").fill(password)
  await button(/^Log in$/).press("Enter")
  await page.waitForURL(origin + "/?scenario=sunken-court")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(link(/^Continue$/)).toHaveCount(1)
  await expect(button("Begin Tideglass")).toHaveCount(0)
  await expect(link(/^Continue$/)).toBeInViewport()
  await capture("continue")
  check("continue saved Tideglass from the original entry link")
  await link(/^Continue$/)
    .first()
    .press("Enter")
  await expect(button(/Swear a witness pact/)).toBeVisible()
  await expect(page.getByText(math).filter({ visible: true })).toBeVisible()
  check("reloading the restored roll")
  await page.reload()
  await expect(button(/Swear a witness pact/)).toBeVisible()
  if (!interrupt) await savedSprite()
  assert.deepEqual(await snapshot(), rolled)
  await expect(page.getByText(math).filter({ visible: true })).toBeVisible()
  await fits()
  await tap(/Swear a witness pact/)
  await expect(page.getByRole("heading", { name: "Lantern Quay" })).toBeFocused()
  const bellNote = page.getByText("A note beneath the quay bell")
  await bellNote.press("Enter")
  await tap(/Ask Mara about the register/)
  await expect(page.getByText(/ferry cleat/)).toBeVisible()
  await fits()
  await capture("bell")
  assert.deepEqual((await snapshot()).moves, ["ferry", "align", "pact"])
  await bellNote.tap()
  await tap(/Hide the proof/)
  check("court opening")
  await expect(page.getByRole("heading", { name: "Lantern Quay" })).toBeFocused()
  await expect(button(/Enter the Sunken Court/)).toBeEnabled()
  await button(/Enter the Sunken Court/).press("Enter")
  await expect(page.getByText(/secret ferry rope/).first()).toBeVisible({ timeout: 15000 })
  check("first player turn and durable narration")
  const input = page.getByPlaceholder("Type what you do…")
  await expect(input).toBeEnabled()
  await capture("court")
  await input.fill("I inspect the brass ledger.")
  const held = interruptReply ? once(app, "message", { signal: AbortSignal.timeout(12000) }) : null
  await button("Send action").press("Enter")
  if (held) {
    check("reload after action commit before reply")
    assert.equal((await held)[0], "turn-saved")
    const markerPresent = () =>
      page.evaluate(() => Object.keys(sessionStorage).some((k) => k.startsWith("eldoria:turn:")))
    assert(await markerPresent(), "Expected pending turn before reload")
    await page.reload()
    await expect(page.getByText(/secret ferry rope/).first()).toBeVisible()
    assert(await markerPresent(), "Expected pending turn after reload")
    await expect(input).toHaveValue("I inspect the brass ledger.")
    await expect(
      page.getByText(/Waiting for the saved reply/).filter({ visible: true }),
    ).toBeVisible()
    await expect(button("Send action")).toBeDisabled()
    app.send("finish-turn")
  }
  const answer = page.getByText(/a ferry ticket dated tomorrow/).first()
  await expect(answer).toBeVisible({ timeout: 15000 })
  const narrationCount = async () =>
    (await cluster.exec("SELECT count(*)::int AS n FROM game_events WHERE event_type='narration'"))
      .rows[0].n
  await expect.poll(narrationCount).toBe(2)
  await expect(input).toBeEnabled({ timeout: 10000 })
  await expect(input).toHaveValue("")
  check("reloading completed turn")
  await page.reload()
  await expect(answer).toBeVisible()
  await expect(input).toBeEnabled()
  assert.equal(await narrationCount(), 2)
  await expect(input).toHaveValue("")
  assert.equal(
    (
      await cluster.exec(
        "SELECT count(*)::int AS n FROM game_events WHERE event_type='player_action'",
      )
    ).rows[0].n,
    1,
  )
  assert.deepEqual((await snapshot()).moves, ["ferry", "align", "pact", "hide", "court"])
  check("confirmed companion reply and return")
  const journal = button(/Tideglass journal/)
  await journal.press("Enter")
  await page.getByText("Letter from Ysra Venn", { exact: true }).tap()
  await button(/Draft a reply/).press("Enter")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue(/introduce me to the passenger who signed twice/)
  assert.equal(await narrationCount(), 2)
  await button("Send action").tap()
  await expect(page.getByText(/courier ties your message/).first()).toBeVisible()
  await expect.poll(narrationCount).toBe(3)
  await expect(input).toBeEnabled()
  await page.reload()
  await expect(input).toBeEnabled()
  await expect(journal).toContainText("Postscript")
  await journal.tap()
  await page.getByText("Postscript from Ysra Venn", { exact: true }).press("Enter")
  await expect(page.getByText(/Her name is Linet/)).toBeVisible()
  await fits()
  await button(/Draft the next step/).press("Enter")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue(/Linet and the sealed purse/)
  await journal.press("Enter")
  await page.getByText("Postscript from Ysra Venn", { exact: true }).tap()
  await expect(button(/Draft the next step/)).toBeDisabled()
  await page.keyboard.press("Escape")
  await expect(input).toHaveValue(/Linet and the sealed purse/)
  assert.equal(await narrationCount(), 3)
  check("borrowed hour opens on confirmed clue")
  let retired = 0
  const send = async (line, count) => {
    // Radix restores focus as the suggestion sheet closes. Do not send a
    // keystroke into its closing focus trap, or assume a streamed line is saved.
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(button("Send action")).toBeEnabled()
    await button("Send action").press("Enter")
    await expect.poll(narrationCount, { timeout: 15000 }).toBe(count - retired)
    await expect(page.getByText(line).filter({ visible: true }).first()).toBeVisible({
      timeout: 15000,
    })
    const composer = page.getByPlaceholder("Type what you do…")
    await expect(composer).toBeEnabled()
    await expect(composer).toHaveValue("")
    await expect
      .poll(() =>
        page.evaluate(() => Object.keys(sessionStorage).some((k) => k.startsWith("eldoria:turn:"))),
      )
      .toBe(false)
  }
  await send(/Linet hands you the cog/, 4)
  await page.reload()
  const openClock = async (label) => {
    const book = button(/Tideglass journal/)
    await expect(book).toContainText(label)
    await book.press("Enter")
    await page.locator("summary").filter({ hasText: "Postscript from Ysra Venn" }).press("Enter")
    await expect(page.getByRole("region", { name: "The borrowed hour" })).toBeVisible()
    await fits()
  }
  await openClock("New crossing")
  await expect(button(/Raise the tide stairs/)).toBeEnabled()
  await expect(button(/Keep the night ferry/)).toBeEnabled()
  const ferry = interruptReply
  const item = ferry ? "Pearl fare" : "Dawn key"
  await button(ferry ? /Keep the night ferry/ : /Raise the tide stairs/).press("Enter")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue(ferry ? /without a register/ : /raise the tide stairs/)
  assert.equal(await narrationCount(), 4)
  await send(ferry ? /slips a pearl/ : /passes you a warm key/, 5)
  check("close first court after confirming " + item)
  await page.context().close()
  const stageOfSave = async () =>
    (
      await cluster.exec(`SELECT story_memory->'courtRecord'->>'stage' AS stage,
    story_memory->'courtRecord'->>'route' AS route,
    story_memory->'lastTurn'->'memory'->'courtRecord'->>'stage' AS prior FROM game_sessions`)
    ).rows[0]
  const heldState = { stage: "held", route: ferry ? "ferry" : "stairs", prior: "clock" }
  assert.deepEqual(await stageOfSave(), heldState)
  if (ferry) {
    check("simulate an older save without checkpoints")
    await cluster.exec(
      `UPDATE game_sessions SET story_memory = (story_memory - 'courtRecord') #- '{lastTurn,memory,courtRecord}'`,
    )
    assert.equal((await stageOfSave()).stage, null)
  }
  await cluster.exec(`INSERT INTO game_events (id,session_id,event_type,message)
    SELECT gen_random_uuid()::text, id, 'system', 'The watch changes.' FROM game_sessions CROSS JOIN generate_series(1,21)`)
  check("new signed-in context with " + item + " outside recent chat")
  page = await phone(true)
  await page.goto(origin + "/login")
  await page.locator("#email").fill("mira@example.test")
  await page.locator("#password").fill(password)
  await button(/^Log in$/).press("Enter")
  const resume = link(/^Continue$/).first()
  await expect(resume).toBeVisible()
  check("continue the court from the signed-in cover")
  await resume.press("Enter")
  const openTools = async () => {
    const menu = button(/Open menu/)
    await expect(menu).toBeEnabled()
    await expect(menu).toHaveAttribute("aria-expanded", "false")
    await menu.press("Enter")
    const drawer = page.getByRole("dialog", { name: "Character & Tools" })
    await expect(drawer).toBeVisible()
    return drawer
  }
  const checkDrawer = async (spent) => {
    check("mobile story and inventory · " + (spent ? "spent" : "held"))
    const drawer = await openTools()
    await drawer.getByRole("tab", { name: "Items" }).tap()
    const keepsake = drawer.getByRole("region", { name: "Tideglass keepsake" })
    await expect(keepsake).toContainText(item + (spent ? " · Spent" : " · In hand"))
    await expect(keepsake.getByRole("button")).toHaveCount(0)
    await expect(keepsake).toContainText(
      spent ? "Draft a personal reply" : "Send the draft unchanged",
    )
    await drawer.getByRole("tab", { name: "Story" }).press("Enter")
    const log = drawer.getByRole("region", { name: "Voyage through Llerivalen" })
    await expect(log).toContainText(spent ? "Read the morning letter" : "with the " + item)
    await expect(log.locator("summary").filter({ hasText: "The borrowed hour" })).toContainText(
      spent ? "Complete" : "In progress",
    )
    await fits()
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
  }
  await checkDrawer(false)
  await expect.poll(stageOfSave).toEqual(heldState)
  // This named sheet can arrive during a reload, after other controls appear.
  // Dismiss it the same way a keyboard player would, leaving the limit intact.
  await page.addLocatorHandler(
    page.getByRole("dialog", { name: "Keep playing" }),
    async (notice) => {
      await expect(notice).toContainText(/You have [12] turns? left|No turns left until midnight UTC/)
      await page.keyboard.press("Escape")
      await expect(notice).toBeHidden()
    },
  )
  const forgetChat = async (label) => {
    check("reopen without any conversation · " + label)
    const url = page.url()
    await page.goto("about:blank")
    retired += await narrationCount()
    // Only the disposable local cluster created for this synthetic journey.
    await cluster.exec("DELETE FROM game_events WHERE event_type IN ('player_action','narration')")
    if (label.includes("Spent")) {
      await page.goto(origin)
      await expect(page.getByText("The borrowed hour · Complete").first()).toBeVisible()
      await expect(page.getByText(/Read the morning letter from Ysra Venn/).first()).toBeVisible()
      await expect(page.getByText(/First turn at court/)).toHaveCount(0)
      await fits()
      await link(/^Continue$/)
        .first()
        .press("Enter")
    } else {
      await page.goto(url)
    }
    const saved = page.getByRole("region", { name: "Saved court story" })
    await expect(saved).toBeVisible()
    await expect(saved).toContainText(label)
    await expect(button(/Start story/)).toHaveCount(0)
    await fits()
    assert.equal(await narrationCount(), 0)
    return saved
  }
  const heldCard = await forgetChat(item + " · In hand")
  await heldCard.getByRole("button", { name: /Preview next action/ }).press("Enter")
  const restoredInput = page.getByPlaceholder("Type what you do…")
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue(ferry ? /pay the Pearl fare/ : /turn the Dawn key/)
  await restoredInput.fill("")
  await checkDrawer(false)
  await openClock(item)
  await expect(
    page.getByRole("region", { name: "The borrowed hour" }).getByText(item + " · In hand"),
  ).toBeVisible()
  await expect(button(/Raise the tide stairs|Keep the night ferry/)).toHaveCount(0)
  const use = ferry ? /Call at the Moon Garden/ : /Open the sealed gallery/
  await button(use).tap()
  await expect(page.getByPlaceholder("Type what you do…")).toBeFocused()
  assert.equal(await narrationCount(), 0)
  await send(ferry ? /Two sisters meet/ : /gallery doors swing open/, 6)
  await expect
    .poll(
      async () =>
        (
          await cluster.exec(
            "SELECT story_summary = 'Mira is at the quay.' AND summary_events_count >= 20 AS summarized FROM game_sessions",
          )
        ).rows[0].summarized,
    )
    .toBe(true)
  assert.deepEqual(await stageOfSave(), { ...heldState, stage: "spent", prior: "held" })
  await forgetChat(item + " · Spent")
  await checkDrawer(true)
  await openClock("Morning letter")
  await expect(
    page.getByRole("region", { name: "The borrowed hour" }).getByText(item + " · Spent"),
  ).toBeVisible()
  await expect(
    page
      .locator("figcaption")
      .filter({ hasText: ferry ? /Moon Garden · Hidden landing/ : /Lantern Quay · Open hearings/ }),
  ).toBeVisible()
  await expect(button(use)).toHaveCount(0)
  check("morning letter and personal answer")
  await button(/Draft a personal reply/).press("Enter")
  await expect(page.getByPlaceholder("Type what you do…")).toBeFocused()
  await send(/folds the reply into a paper boat/, 7)
  assert.deepEqual(await stageOfSave(), { ...heldState, stage: "answered", prior: "spent" })
  await forgetChat("Your morning reply was delivered")
  await openClock("Glass Finch")
  await expect(page.getByText(/Reply delivered/)).toBeVisible()
  await expect(button(/Draft a personal reply/)).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await restoredInput.fill("I return to the quay.")
  await expect(restoredInput).toHaveValue("I return to the quay.")
  await send(/clock keeps ordinary time/, 8)
  check("confirm one Glass Finch route and preserve the draft")
  const book = button(/Tideglass journal/)
  await book.press("Enter")
  const quest = page.getByRole("region", { name: "The Glass Finch" })
  await expect(quest).toBeVisible()
  await expect(quest).toContainText("words of our oath")
  const first = ferry ? /Teach it a private call/ : /Read the deeds aloud/
  const second = ferry ? /Pass the call to the pilots/ : /Return the six berths/
  await expect(quest).toContainText(ferry ? "Only boats that know" : "public record")
  await fits()
  await quest.getByRole("button", { name: first }).press("Enter")
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue(
    ferry ? /quiet call for the hidden landing/ : /read the missing deeds aloud/,
  )
  const readFinch = async () =>
    (await cluster.exec("SELECT story_memory->'courtRecord'->'finch' AS finch FROM game_sessions"))
      .rows[0].finch
  assert.equal(await readFinch(), null)
  await book.tap()
  await expect(quest.getByRole("button", { name: first })).toBeDisabled()
  await page.keyboard.press("Escape")
  await send(ferry ? /whistles once/ : /petition box springs/, 9)
  const path = ferry ? "bond" : "town"
  assert.deepEqual(await readFinch(), { path, delivered: false })
  const next = await forgetChat("One delivery left")
  await expect(next.getByRole("button", { name: first })).toHaveCount(0)
  await expect(next.getByText("Visit the night market")).toHaveCount(0)
  const delivery = next.getByRole("button", { name: second })
  await expect(delivery).toBeEnabled()
  await delivery.scrollIntoViewIfNeeded()
  await delivery.tap()
  await expect(restoredInput).toBeFocused()
  if (ferry) {
    check("reload during delivery with only system rows as an anchor")
    const saved = once(app, "message", { signal: AbortSignal.timeout(12000) })
    await button("Send action").press("Enter")
    assert.equal((await saved)[0], "delivery-saved")
    await page.reload()
    await expect(restoredInput).toHaveValue(/two notes to the night pilots/)
    await expect(
      page.getByText(/Waiting for the saved reply/).filter({ visible: true }),
    ).toBeVisible()
    await expect(button("Send action")).toBeDisabled()
    app.send("finish-turn")
    check("show the recovered delivery reply")
    await expect.poll(narrationCount, { timeout: 15000 }).toBe(1)
    await expect(
      page
        .getByText(/pilots carry the tune/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible({ timeout: 15000 })
    await expect(restoredInput).toHaveValue("")
    await expect(restoredInput).toBeEnabled()
    assert.equal(await narrationCount(), 1)
  } else {
    await send(/first crew ties/, 10)
  }
  assert.deepEqual(await readFinch(), { path, delivered: true })
  const landmark = ferry ? "The pilots’ roost" : "The free pier"
  const returned = await forgetChat(landmark)
  await expect(returned.getByRole("button", { name: second })).toHaveCount(0)
  await expect(returned).toContainText(ferry ? "Two witness marks" : "Rent collectors turn back")
  await expect(book).toContainText("Finch delivered")
  async function readScenes(empty) {
    check(empty ? "book from saved scenes without chat" : "book with print-only transcript")
    const drawer = await openTools()
    await drawer.getByRole("tab", { name: "Story" }).tap()
    await drawer.getByRole("button", { name: "Reading tools" }).press("Enter")
    await drawer.getByRole("button", { name: "Read as Book" }).press("Enter")
    const reader = page.getByRole("dialog", { name: "Storybook" })
    await expect(reader).toBeVisible()
    const pages = reader.getByRole("region", { name: "Saved scenes" })
    if (!empty) await reader.locator("summary").filter({ hasText: "Saved scenes" }).press("Enter")
    await expect(pages).toContainText(landmark)
    await expect(pages).toContainText("The Glass Finch")
    await expect(pages).toContainText("You slipped the tide register to Ysra")
    await expect(pages).toContainText("You promised to testify together")
    await expect(pages).not.toContainText("The Bell Below")
    await pages.getByRole("button", { name: "Jump to latest saved scene" }).press("Enter")
    await expect(pages.getByRole("heading", { name: "The Glass Finch" })).toBeFocused()
    await pages.getByRole("button", { name: "Back to first saved scene" }).tap()
    await expect(pages.getByRole("heading", { name: "Tideglass · Dusk" })).toBeFocused()
    await expect(reader.getByText("No story pages yet.")).toHaveCount(0)
    await reader.getByRole("button", { name: "Large", exact: true }).tap()
    await expect(reader.locator("article")).toHaveAttribute("data-storybook-size", "large")
    await fits()
    if (empty) await expect(reader.getByRole("button", { name: /Print/ })).toHaveCount(0)
    else {
      await page.emulateMedia({ media: "print" })
      const paper = page.locator("#storybook-print")
      await expect(paper.locator("details[open].storybook-no-print")).toHaveCSS("display", "none")
      await expect(paper.getByText(/seed of blue glass/)).toBeVisible()
      await page.emulateMedia({ media: "screen" })
    }
    await page.keyboard.press("Escape")
    await expect(reader).toBeHidden()
    if (await drawer.isVisible()) await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
  }
  await readScenes(true)
  check("return visit without chat and back to an existing draft")
  const interaction = ferry ? /Answer with the two notes/ : /Lift the toll bowl/
  const proof = ferry ? "One hull slips under" : "A shore crab"
  const scene = (scope) => scope.getByRole("region", { name: "Return visit" })
  const visit = scene(returned)
  await expect(visit.getByText(new RegExp(proof))).toBeHidden()
  await visit.getByRole("button", { name: interaction }).press("Enter")
  await expect(visit.getByText(new RegExp(proof))).toBeVisible()
  await visit.getByRole("button", { name: "Back to story" }).tap()
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue("")
  await restoredInput.fill("I keep my own draft.")
  await book.press("Enter")
  const sheet = page.getByRole("dialog", { name: "From the quay to court" })
  check("night market, companion notes and return with draft")
  const signalDraft = await checkMarket({ page, ferry, sheet, restoredInput, fits })
  assert.deepEqual(await readFinch(), { path, delivered: true })
  assert.equal(await narrationCount(), 0)
  const pageVisit = scene(sheet)
  await pageVisit.getByRole("button", { name: interaction }).tap()
  await expect(pageVisit.getByRole("button", { name: /Preview a story turn/ })).toBeDisabled()
  await pageVisit.getByRole("button", { name: "Back to story" }).press("Enter")
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue("I keep my own draft.")
  await restoredInput.fill("")
  await book.tap()
  await pageVisit.getByRole("button", { name: interaction }).press("Space")
  await expect(pageVisit.getByText(new RegExp(proof))).toBeVisible()
  await fits()
  await pageVisit.getByRole("button", { name: /Preview a story turn/ }).press("Enter")
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue(ferry ? /Tavia’s line/ : /brass token/)
  assert.equal(await narrationCount(), 0)
  assert.deepEqual(await readFinch(), { path, delivered: true })
  check("confirm the visit as an ordinary narrated turn")

  await send(/seed of blue glass/, 11)
  assert.deepEqual(await readFinch(), { path, delivered: true })
  await readScenes(false)
  check("confirm the solved signal and leave a new place on the map")
  await restoredInput.fill(signalDraft)
  await send(ferry ? /kettle sings/ : /pilot folds a chart/, 12)
  const signal = { path, delivered: true, signal: "trade" }
  assert.deepEqual(await readFinch(), signal)
  const place = ferry ? "The room above the arcade" : "The nameless berth"
  const reopened = await forgetChat(place)
  const homecoming = reopened.getByRole("region", { name: "Harbor homecoming" })
  await expect(homecoming.getByRole("heading", { name: place })).toBeVisible()
  await fits()
  await homecoming.getByRole("button", { name: /Preview/ }).press("Enter")
  await expect(restoredInput).toBeFocused()
  await expect(restoredInput).toHaveValue(ferry ? /pull up a stool/ : /bench beside the pilot/)
  await book.tap()
  const remembered = sheet.getByRole("region", { name: "Harbor homecoming" })
  await expect(remembered.getByRole("button", { name: /Preview/ })).toBeDisabled()
  await expect(sheet.getByRole("region", { name: "Voyage through Llerivalen" })).toContainText(place)
  await page.keyboard.press("Escape")
  assert.equal(await narrationCount(), 0)
  assert.deepEqual(await readFinch(), signal)
  if (errors.length) console.error("Unexpected diagnostics", errors)
  assert.deepEqual(errors, [])
  await fits()
  }
} catch (error) {
  console.error("Failed at", stage, error.name, errors)
  if (page) {
    if (process.argv.includes("--capture-opening"))
      await page.screenshot({ path: "test-results/synthetic-failure.png" }).catch(() => {})
    if (stage === "walk from a map conversation to the observatory") {
      await page.screenshot({ path: "test-results/harbor-open-error.png" })
      console.error("Map state", await page.evaluate(() => ({
        dialogs: document.querySelectorAll("dialog").length,
        open: document.querySelector("dialog")?.open,
        title: document.querySelector("dialog h2")?.textContent,
        focus: document.activeElement?.tagName,
      })))
    }
    if (stage === "court opening" && process.argv.includes("--capture-opening")) {
      await page.screenshot({ path: "test-results/court-unavailable.png" })
    }
    console.error(
      "Check",
      error.message.match(
        /strict mode violation|timed out|resolved to \d+ elements|timeout|element\(s\) not found/i,
      )?.[0],
    )
    if (stage.includes("visit") || stage.includes("delivery") || stage.includes("Glass Finch")) {
      console.error(
        "Finch state",
        await page.evaluate(() => ({
          draftLength: document.querySelector('[placeholder="Type what you do…"]')?.value.length,
          pending: Object.keys(sessionStorage).some((key) => key.startsWith("eldoria:turn:")),
          savedDraft: Object.keys(localStorage).some((key) =>
            key.startsWith("eldoria:composer-draft:"),
          ),
          dialogs: document.querySelectorAll('[role="dialog"]').length,
        })),
      )
    }
    if (stage.includes("without any conversation")) {
      console.error("Court return", {
        returnNarrations: (
          await cluster.exec(
            "SELECT count(*)::int AS n FROM game_events WHERE event_type='narration' AND message LIKE '%clock keeps ordinary time%'",
          )
        ).rows[0].n,
        rendered: await page.getByText(/clock keeps ordinary time/).count(),
        sheet: await page.getByRole("dialog", { name: "Keep playing" }).count(),
        saved: await page.locator('[aria-label="Saved court story"]').count(),
        finch: await page.locator('[aria-label="The Glass Finch"]').count(),
        dialogs: await page.getByRole("dialog").count(),
        buttons: await page
          .locator('[aria-label="The Glass Finch"] button')
          .evaluateAll((nodes) => nodes.map((b) => [b.disabled, b.getBoundingClientRect().top])),
        reason: error.message.match(
          /element is not enabled|intercepts pointer events|waiting for locator|outside of the viewport|element is not stable/i,
        )?.[0],
      })
    }
    if (stage.includes("delivery") || stage.includes("Glass Finch")) {
      console.error("Delivery diagnostics", {
        matches: await page.getByText(/pilots carry the tune/).count(),
        quest: await page.getByText(/whistles once|petition box springs/).count(),
        questVisible: await page
          .getByText(/whistles once|petition box springs/)
          .filter({ visible: true })
          .count(),
        visible: await page
          .getByText(/pilots carry the tune/)
          .filter({ visible: true })
          .count(),
        hasReply: (
          await cluster.exec(
            "SELECT count(*)::int AS n FROM game_events WHERE event_type='narration' AND message LIKE '%pilots carry the tune%'",
          )
        ).rows[0].n,
        sheet: await page.getByRole("dialog", { name: "Keep playing" }).count(),
        timeoutCause: error.message.match(
          /locator handler|waiting for|strict mode|expected|unexpected|intercepts pointer events/i,
        )?.[0],
      })
    }
    const matches = page.getByText(/You rolled/)
    console.error(
      "Roll rows",
      await matches
        .evaluateAll((nodes) =>
          nodes.map((n) => [
            n.tagName,
            n.getClientRects().length,
            n.textContent.match(/(Miss|Success) · You rolled [\d +=]+ against 13/)?.[0],
          ]),
        )
        .catch(() => []),
    )
  }
  if (
    interrupt ||
    stage === "court opening" ||
    stage === "first player turn and durable narration"
  ) {
    console.error(
      "Saved moves",
      (
        await cluster.exec(
          "SELECT jsonb_array_length(story_memory->'tideglass'->'moves') AS n FROM game_sessions",
        )
      ).rows,
    )
    console.error(
      "Events",
      (
        await cluster.exec(
          "SELECT event_type, count(*)::int AS n FROM game_events GROUP BY event_type",
        )
      ).rows,
    )
  }
  console.error(error.stack?.split("\n").find((line) => line.includes("entry.mjs:")))
  process.exitCode = 1
} finally {
  try {
    await browser?.close()
  } finally {
    if (app && app.exitCode === null && !app.signalCode) {
      const exited = once(app, "exit")
      app.kill()
      await exited
    }
    await cluster.close()
  }
}

if (!process.exitCode)
  console.log(
    process.argv.includes("--freeplay") ? "PASS: free play, narrator mode, typed travel, saved quest and return" :
      "PASS: synthetic authenticated entry, save, resume, court reply, crossing, redemption and teardown",
  )
