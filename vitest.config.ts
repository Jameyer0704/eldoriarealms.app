import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

export default defineConfig({
  plugins: [
    {
      name: "tmj-json",
      enforce: "pre",
      transform(code, id) {
        if (!id.split("?")[0]?.endsWith(".tmj")) return
        return { code: `export default ${code}`, map: null }
      },
    },
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // `server-only` throws when imported outside an RSC build; tests run the
      // server logic directly, so alias it to a no-op stub.
      "server-only": fileURLToPath(new URL("./tests/stubs/empty.ts", import.meta.url)),
      // next/font/google is a Next compiler transform; unit tests import lobby modules directly.
      "next/font/google": fileURLToPath(new URL("./tests/stubs/next-font-google.ts", import.meta.url)),
      "next/font/local": fileURLToPath(new URL("./tests/stubs/next-font-local.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Report on the business logic only. Server actions that require a live
      // DB drag the number down but aren't unit-testable here; they're covered
      // by the (DB-backed) e2e suite instead.
      include: ["lib/**/*.ts", "app/actions/**/*.ts"],
      exclude: ["lib/**/*.d.ts", "**/*.config.*"],
      reporter: ["text-summary", "text", "html", "lcov"],
      // Thresholds are a regression ratchet. Measured after Phase 8/9 work:
      // lib/game is already high (~80%+ on rules). Overall lib+actions still
      // pulled down by thin server-action coverage. We have raised from the
      // initial 25/18 baseline now that billing quota + several game rule +
      // e2e smoke suites exist. Continue ratcheting as core action tests land.
      thresholds: {
        // Measured after Phase 8/9 work + new action guard test (2026-06 session).
        // Slightly below actual to keep the gate green while we land more
        // server-action + DB-backed integration tests. Raise these (toward 60%+)
        // in the next pass as more of the critical paths in app/actions get coverage.
        statements: 29,
        branches: 20,
        functions: 28,
        lines: 29,
      },
    },
  },
})
