/** Engine-agnostic fade contract. Phaser adapters implement this; rules do not import Phaser. */
export type RegionFadeAdapter = {
  fadeOut(durationMs: number): Promise<void>
  fadeIn(durationMs: number): Promise<void>
}

export const instantFadeAdapter: RegionFadeAdapter = {
  async fadeOut() {},
  async fadeIn() {},
}
