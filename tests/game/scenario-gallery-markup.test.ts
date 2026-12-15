import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("scenario gallery markup", () => {
  it("is a thumb-friendly text gallery with no images", () => {
    const src = read("components/game/scenario-gallery.tsx")
    expect(src).toMatch(/Play this scenario/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/overflow-x-auto/)
    expect(src).toMatch(/min-w-0/)
    expect(src).not.toMatch(/<img|CachedArtImage|next\/image/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).toMatch(/All/)
    for (const genre of ["Intrigue", "Heist", "Romance", "Academy", "Mystery", "Survival"]) {
      expect(src).toContain(genre)
    }
  })

  it("lobby launches with the scenario id and world links back to the lobby", () => {
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/createGameWithEmptyPlayer\([\s\S]*scenario\?\.id/)
    expect(lobby).toMatch(/starterScenarioById/)
    expect(lobby).toMatch(/ScenarioGallery/)
    const world = read("components/marketing/world-index.tsx")
    expect(world).toMatch(/\/\?scenario=\$\{/)
    expect(world).toMatch(/Play a scenario/)
    expect(world).not.toMatch(/mature|nsfw|21\+/i)
    const creator = read("components/character-creator.tsx")
    const room = read("components/game-room.tsx")
    expect(room).toContain("session.story_memory?.starterScenarioId")
    expect(creator).toContain("recommendedId={recommendedId}")
    expect(creator).not.toContain("eldoria-archetype-hint")
  })
})
