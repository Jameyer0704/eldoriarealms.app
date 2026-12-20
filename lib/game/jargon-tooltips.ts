const TIPS: Record<string, string> = {
  DC: "Difficulty Class—the number a roll must meet to succeed.",
  modifier: "The bonus or penalty added to the d20 from your ability score and training.",
}

export function jargonTip(term: string): string | null {
  return TIPS[term] ?? TIPS[term.toLowerCase()] ?? null
}
