import { Fraunces } from "next/font/google"

/** Story prose face. Loaded by the demo route and available for later cutover. */
export const storyDisplay = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-story-display",
  display: "swap",
})
