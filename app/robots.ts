import type { MetadataRoute } from "next"
import { ROBOTS_DISALLOW, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...ROBOTS_DISALLOW] }],
    sitemap: `${siteOriginFromEnv()}/sitemap.xml`,
  }
}