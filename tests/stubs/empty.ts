// Stub for `import "server-only"` under vitest (node env): the real module
// throws when imported outside a React Server Component build. Tests exercise
// the server logic directly, so we alias it to this no-op (see vitest.config.ts).
export {}
