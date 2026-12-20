export type StoryBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "dialogue"; speaker: string | null; text: string }
  | { kind: "detail"; summary: string; body: string }