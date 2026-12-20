import Link from "next/link"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export function ExploreEldoria() {
  const lore = lorePages()
  return (
    <section
      aria-labelledby="explore-eldoria"
      className="mx-auto w-full min-w-0 max-w-5xl px-4 py-12 text-[#fff0cf]"
    >
      <h2 id="explore-eldoria" className="font-display text-2xl font-semibold tracking-wide">
        Explore Eldoria
      </h2>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#c5d6db]">
        Open a play guide or a world chronicle, then start Eldoria Realms in your browser.
      </p>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg text-[#f4bd6e]">Play guides</h3>
          <ul className="mt-3 space-y-1">
            {PLAY_LANDINGS.map((page) => (
              <li key={page.slug}>
                <Link
                  href={page.path}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-base text-[#c5d6db] hover:text-[#fff0cf] hover:underline"
                >
                  {page.heading}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-lg text-[#f4bd6e]">Worlds</h3>
          <ul className="mt-3 space-y-1">
            <li>
              <Link
                href="/worlds"
                className="inline-flex min-h-11 max-w-full items-center break-words text-base text-[#c5d6db] hover:text-[#fff0cf] hover:underline"
              >
                All worlds
              </Link>
            </li>
            {WORLD_REALMS.map((realm) => (
              <li key={realm.slug}>
                <Link
                  href={`/world/${realm.slug}`}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-base text-[#c5d6db] hover:text-[#fff0cf] hover:underline"
                >
                  {realm.title}
                </Link>
              </li>
            ))}
            {lore.map((page) => (
              <li key={page.slug}>
                <Link
                  href={`/world/${page.slug}`}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-base text-[#c5d6db] hover:text-[#fff0cf] hover:underline"
                >
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
