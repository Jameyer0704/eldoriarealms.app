import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    lang: "en-US",
    name: "Eldoria: Living Realms",
    short_name: "Eldoria",
    categories: ["games", "entertainment"],
    description: "A fantasy romance adventure you play on your phone.",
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