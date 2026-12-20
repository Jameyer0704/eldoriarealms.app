import type { MetadataRoute } from "next"
import { POSITIONING_LINE, SHARE_SITE_NAME } from "@/lib/seo/public-routes"

export default function manifest(): MetadataRoute.Manifest {
  return {
    lang: "en-US",
    name: SHARE_SITE_NAME,
    short_name: "Eldoria",
    categories: ["games", "entertainment"],
    description: POSITIONING_LINE,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1a1216",
    theme_color: "#1a1216",
    icons: [
      { src: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }
}