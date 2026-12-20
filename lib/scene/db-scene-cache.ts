import "server-only"

import type { SceneImageCache } from "@/lib/scene/cache"
import { peekGeneratedArt, persistGeneratedArtUrl } from "@/lib/art/cache"

export class DbSceneImageCache implements SceneImageCache {
  constructor(private readonly modelLabel: string) {}

  async get(key: string): Promise<string | null> {
    return peekGeneratedArt(key)
  }

  async set(key: string, artifactUrl: string): Promise<void> {
    await persistGeneratedArtUrl(key, artifactUrl, this.modelLabel)
  }
}