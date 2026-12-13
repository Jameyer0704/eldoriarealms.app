import type { MetadataRoute } from "next"

const baseUrl = process.env.BETTER_AUTH_URL ?? "https://eldoria.app"

const paths = [
  "/",
  "/pricing",
  "/login",
  "/signup",
  "/terms",
  "/privacy",
  "/cookies",
  "/acceptable-use",
  "/content-policy",
  "/refunds",
  "/dmca",
  "/ai-disclosure",
] as const

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const origin = baseUrl.replace(/\/$/, "")
  return paths.map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
    lastModified: now,
  }))
}