export const DEFAULT_PUBLIC_ORIGIN = "https://v0-dungeons-and-dragons-game-silk.vercel.app"

export function siteOriginFromEnv(): string {
  return (process.env.BETTER_AUTH_URL?.trim() || DEFAULT_PUBLIC_ORIGIN).replace(/\/$/, "")
}