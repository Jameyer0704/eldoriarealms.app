import { siteOriginFromEnv } from "./default-origin"

const apex = "https://eldoriarealms.app"

// Only public metadata follows the verified production aliases. Keep auth,
// transactional links and explicit preview origins on their own configuration.
export function canonicalOriginFromEnv(): string {
  let url: URL
  try {
    url = new URL(siteOriginFromEnv())
  } catch {
    return apex
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return apex
  if (
    url.hostname === "v0-dungeons-and-dragons-game-silk.vercel.app" ||
    url.hostname === "www.eldoriarealms.app" ||
    url.hostname === "eldoriarealms.app"
  )
    return apex
  return url.origin + url.pathname.replace(/\/+$/, "")
}
