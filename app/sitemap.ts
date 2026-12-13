import type { MetadataRoute } from "next"
import { allPublicSitemapPaths, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOriginFromEnv()
  return allPublicSitemapPaths().map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
  }))
}