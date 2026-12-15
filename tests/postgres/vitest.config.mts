import { defineConfig, mergeConfig } from "vitest/config"
import { createRequire } from "node:module"
import root from "../../vitest.config"

const resolve = createRequire(import.meta.url).resolve

export default mergeConfig(
  { resolve: root.resolve },
  defineConfig({
    resolve: {
      alias: {
        "@electric-sql/pglite": resolve("@electric-sql/pglite"),
      },
    },
    test: {
      include: ["tests/postgres/*.fixture.mjs"],
      maxWorkers: 1,
      environment: "node",
      hookTimeout: 30_000,
      testTimeout: 15_000,
      server: { deps: { inline: [/drizzle-orm[\\/]pglite/] } },
    },
  }),
)
