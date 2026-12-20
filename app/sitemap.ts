import type { MetadataRoute } from "next"
import { SITEMAP_LASTMOD, allPublicSitemapPaths, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOriginFromEnv()
  const lastModified = SITEMAP_LASTMOD
  return allPublicSitemapPaths().map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
    lastModified,
  }))
}
