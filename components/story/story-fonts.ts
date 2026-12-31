import localFont from "next/font/local"

/** Self-hosted look A faces loaded from local font files. */
export const cinzel = localFont({
  src: "../../public/fonts/Cinzel-Variable.ttf",
  display: "swap",
  variable: "--font-eldoria-cinzel",
  weight: "500 800",
})

export const fraunces = localFont({
  src: [
    {
      path: "../../public/fonts/Fraunces-Variable.ttf",
      weight: "400 600",
      style: "normal",
    },
    {
      path: "../../public/fonts/Fraunces-Italic-Variable.ttf",
      weight: "400 600",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-eldoria-fraunces",
})

export const cormorant = localFont({
  src: [
    {
      path: "../../public/fonts/CormorantGaramond-Variable.ttf",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "../../public/fonts/CormorantGaramond-Italic-Variable.ttf",
      weight: "400 700",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-eldoria-cormorant",
})

/** Story prose face. Loaded by the demo route and available for later cutover. */
export const storyDisplay = fraunces

export const eldoriaFontVariables = `${cinzel.variable} ${fraunces.variable} ${cormorant.variable}`
