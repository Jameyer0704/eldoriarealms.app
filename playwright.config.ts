import { defineConfig, devices } from "@playwright/test"

const playtest = process.env.PLAYTEST === "1"
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ||
  (playtest ? "http://localhost:3317" : "http://127.0.0.1:3100")

const playtestUse = {
  baseURL,
  trace: "retain-on-failure" as const,
  screenshot: "off" as const,
  video: "off" as const,
}

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: playtest ? 180_000 : 30_000,
  expect: { timeout: playtest ? 15_000 : 5_000 },
  fullyParallel: !playtest,
  workers: playtest ? 1 : undefined,
  reporter: playtest
    ? [
        ["list"],
        ["json", { outputFile: "test-results/playtest-results.json" }],
      ]
    : [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    actionTimeout: playtest ? 15_000 : undefined,
  },
  projects: [
    {
      name: "chromium",
      testIgnore: /playtest\//,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "desktop-guest",
      testMatch: /playtest\/.*\.spec\.ts/,
      grepInvert: /@signed-in-only/,
      use: {
        ...devices["Desktop Chrome"],
        ...playtestUse,
        viewport: { width: 1280, height: 800 },
      },
      metadata: { persona: "guest", form: "desktop" },
    },
    {
      name: "desktop-signed-in",
      testMatch: /playtest\/.*\.spec\.ts/,
      grepInvert: /@guest-only/,
      use: {
        ...devices["Desktop Chrome"],
        ...playtestUse,
        viewport: { width: 1280, height: 800 },
      },
      metadata: { persona: "signed-in", form: "desktop" },
    },
    {
      name: "phone-guest",
      testMatch: /playtest\/.*\.spec\.ts/,
      grepInvert: /@signed-in-only/,
      use: {
        ...devices["Desktop Chrome"],
        ...playtestUse,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
      metadata: { persona: "guest", form: "phone" },
    },
    {
      name: "phone-signed-in",
      testMatch: /playtest\/.*\.spec\.ts/,
      grepInvert: /@guest-only/,
      use: {
        ...devices["Desktop Chrome"],
        ...playtestUse,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
      metadata: { persona: "signed-in", form: "phone" },
    },
  ],
})
