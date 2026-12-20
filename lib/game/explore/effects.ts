/** Engine-owned inventory effects (explore-mode-spec §3.4). */
export type ExploreEngineEffect =
  | { type: "grant_item"; itemId: string; qty: number }
  | { type: "remove_item"; itemId: string; qty: number }
  | { type: "gold"; delta: number }