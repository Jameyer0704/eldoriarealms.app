/** Detect stale-tab errors after a new deployment (missing server actions, stale JS chunks). */

const AUTO_RELOAD_KEY = "eldoria_deploy_auto_reload"
export const CLIENT_BUILD_KEY = "eldoria_client_build_id"

export function isStaleDeployClientError(err: unknown): boolean {
  const name = err instanceof Error ? err.name : ""
  const msg = err instanceof Error ? err.message : String(err ?? "")
  if (name === "ChunkLoadError") return true
  if (/ChunkLoadError/i.test(msg)) return true
  if (/Loading chunk [\w-]+ failed/i.test(msg)) return true
  if (/Failed to fetch dynamically imported module/i.test(msg)) return true
  if (/Server Action.*was not found/i.test(msg)) return true
  if (/Failed to find Server Action/i.test(msg)) return true
  if (/server action not found/i.test(msg)) return true
  return false
}

/**
 * Reload once per tab session so the opener / story start retries on fresh bundles.
 * Returns true if a reload was triggered (callers should not surface the error).
 */
export function tryAutoReloadForStaleDeploy(): boolean {
  if (typeof window === "undefined") return false
  try {
    if (sessionStorage.getItem(AUTO_RELOAD_KEY) === "1") return false
    sessionStorage.setItem(AUTO_RELOAD_KEY, "1")
    window.location.reload()
    return true
  } catch {
    return false
  }
}

/** After a healthy load, allow one more auto-reload on the next deploy. */
export function resetDeployAutoReloadGuard(): void {
  if (typeof window === "undefined") return
  try {
    sessionStorage.removeItem(AUTO_RELOAD_KEY)
  } catch {
    // ignore
  }
}

export async function invokeServerAction<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (err) {
    if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) {
      return new Promise<T>(() => {
        /* reloading */
      })
    }
    throw err
  }
}