/**
 * Structured logger for server actions and Vercel runtime.
 *
 * Design goals:
 * - Dependency-free: plain console + Date, no Node-only imports.
 * - Isomorphic-safe: works in Edge Runtime, Node.js, and test environments.
 * - Single-line JSON emission so log aggregators (Vercel, Datadog, etc.) can
 *   parse each entry as a structured object.
 * - Redaction pass strips keys matching sensitive patterns and truncates any
 *   string value longer than ~500 characters before the payload hits the wire.
 */

const SENSITIVE_KEY_RE = /token|secret|key|password|authorization|prompt|apiKey/i
const MAX_STRING_LENGTH = 500
const TRUNCATION_SENTINEL = "<…truncated>"

/**
 * Recursively sanitise a context object so that:
 *  - Keys matching SENSITIVE_KEY_RE are omitted entirely.
 *  - String values longer than MAX_STRING_LENGTH are replaced with
 *    TRUNCATION_SENTINEL.
 *  - Nested plain objects are recursed into.
 *  - All other value types (number, boolean, null, arrays) are kept as-is.
 *
 * The function is exported so it can be unit-tested in isolation.
 */
export function redact(
  context: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const [k, v] of Object.entries(context)) {
    // Drop sensitive keys entirely
    if (SENSITIVE_KEY_RE.test(k)) continue

    if (typeof v === "string") {
      out[k] = v.length > MAX_STRING_LENGTH ? TRUNCATION_SENTINEL : v
    } else if (
      v !== null &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      !(v instanceof Date)
    ) {
      // Recurse into plain objects
      out[k] = redact(v as Record<string, unknown>)
    } else {
      out[k] = v
    }
  }

  return out
}

type LogLevel = "error" | "warn" | "info"

function emit(
  level: LogLevel,
  event: string,
  context?: Record<string, unknown>,
): void {
  const entry: Record<string, unknown> = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(context ? redact(context) : {}),
  }

  const line = JSON.stringify(entry)

  switch (level) {
    case "error":
      console.error(line)
      break
    case "warn":
      console.warn(line)
      break
    case "info":
      console.log(line)
      break
  }
}

export const logger = {
  error(event: string, context?: Record<string, unknown>): void {
    emit("error", event, context)
  },
  warn(event: string, context?: Record<string, unknown>): void {
    emit("warn", event, context)
  },
  info(event: string, context?: Record<string, unknown>): void {
    emit("info", event, context)
  },
}
