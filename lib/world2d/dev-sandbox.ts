/** Dev-only world sandbox. The only switch is ELDORIA_DEV_SANDBOX=1, and only in development. */
export function isWorld2dDevSandboxEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.NODE_ENV === "development" && env.ELDORIA_DEV_SANDBOX === "1"
}
