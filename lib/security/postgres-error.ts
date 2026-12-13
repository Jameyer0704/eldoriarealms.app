const SQLSTATE = /^[0-9A-Z]{5}$/

export function postgresErrorCode(err: unknown): string | null {
  let current: unknown = err
  for (let i = 0; i < 5; i++) {
    if (!current || typeof current !== "object") break
    const code = (current as { code?: unknown }).code
    if (typeof code === "string" && SQLSTATE.test(code)) return code
    current = (current as { cause?: unknown }).cause
  }
  return null
}