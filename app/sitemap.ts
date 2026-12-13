import type { MetadataRoute } from "next"
import { PUBLIC_SITEMAP_PATHS, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOriginFromEnv()
  return PUBLIC_SITEMAP_PATHS.map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
  }))
}