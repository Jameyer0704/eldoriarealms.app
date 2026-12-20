import { Fraunces, Outfit } from "next/font/google"

/** Landing-only display face. Root layout fonts stay on the SEO stream. */
export const landingDisplay = Fraunces({
  subsets: ["latin"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-landing-display",
  display: "swap",
})

export const landingBody = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-landing-body",
  display: "swap",
})
