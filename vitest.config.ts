import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // `server-only` throws when imported outside an RSC build; tests run the
      // server logic directly, so alias it to a no-op stub.
      "server-only": fileURLToPath(new URL("./tests/stubs/empty.ts", import.meta.url)),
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
      // Thresholds are a regression ratchet, set just below the coverage that
      // currently passes (measured 2026-06: ~27% lines / 20% branches across
      // the whole lib + app/actions scope, with lib/game itself near 80%). They
      // prevent backsliding without failing CI today; raise them as the
      // server-action/DB integration tests land in later passes.
      thresholds: {
        statements: 25,
        branches: 18,
        functions: 25,
        lines: 25,
      },
    },
  },
})
