import type { PlaceRegionId } from "@/lib/content/places"

/** Static hero art for public region pages (no text in image). */
export const REGION_HERO_IMAGE: Record<PlaceRegionId, string> = {
  rivervale: "/images/hero-banner.webp",
  llerivalen: "/images/hero-action.webp",
  silvergale: "/images/hero-desktop-16x9.jpg",
  frosthold: "/images/world-map.webp",
  emberforge: "/images/dungeons-20-26-20daggers-20in-20action.webp",
  silkwood: "/images/hero-mobile-9x16.jpg",
  ashbound_marches: "/images/hero-banner.webp",
}

export const REGION_INTRO_PARAGRAPHS: Record<PlaceRegionId, readonly [string, string, string]> = {
  rivervale: [
    "Rivervale is where river barges, mill wheels, and midnight errands cross on the same plank bridge.",
    "Innkeepers pour cider thick enough to hide a whisper; rivals trade letters in plain sight and call it courtesy.",
    "When a name starts to fade from the ledgers, someone here has already watched the ink go thin.",
  ],
  llerivalen: [
    "Llerivalen crowns the inner sea with marble that still remembers older kings.",
    "Masked balls turn favour into armour, and a smile in the candlelight can cost more than a drawn blade.",
    "Courtiers write history in chalk so they can rewrite it before dawn.",
  ],
  silvergale: [
    "Silvergale keeps its groves under moon-silver boughs that lean together like old confidantes.",
    "Elves and mortals share vows carved into stone the forest refuses to forget.",
    "Every path here asks who you are prepared to become before it lets you pass.",
  ],
  frosthold: [
    "Frosthold guards the northern pass behind gates that frost seals tighter than any lock.",
    "Wolf-oaths bind households to the yard long after guests have gone home.",
    "Honour is measured in scars, shared bread, and who stands on the wall when the horn is thin.",
  ],
  emberforge: [
    "Emberforge beats rhythm into the mountain, and the forges never quite cool.",
    "Smiths pour passion into steel; grudges cool slower than magma and cut just as deep.",
    "A blade finished on the third hook is said to remember the hand that commissioned it.",
  ],
  silkwood: [
    "Silkwood bends paths for those it favours and closes them for those it does not.",
    "Beautiful faces hide teeth; perfume can cover a trap as easily as a bouquet.",
    "Travelers learn to walk as if the trees are listening, because they are.",
  ],
  ashbound_marches: [
    "The Ashbound Marches are a border of burned villages and brittle treaties.",
    "Mercenary banners change with the wind, and every campfire holds a new price list.",
    "Desperation makes strange allies; here, a handshake can be a weapon or a lifeline.",
  ],
}