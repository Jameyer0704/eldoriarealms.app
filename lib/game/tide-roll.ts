// The player sees the same threshold used to resolve both prologue checks.
// The actual roll stays in the existing move log, never in UI state.
export function tideRoll(bonus: number, die?: number) {
  const target = 13
  const minimum = target - bonus
  const chance = (21 - minimum) * 5
  const total = die === undefined ? undefined : die + bonus
  const success = total !== undefined && total >= target
  return {
    total,
    success,
    odds: `Roll ${minimum} or higher · ${chance}% chance`,
    help: `A d20 is a 20-sided die. We roll once and add ${bonus}. A total of ${target} or more succeeds. Your roll is saved, and the story continues even on a miss.`,
    result:
      total === undefined
        ? undefined
        : `${success ? "Success" : "Miss"} · You rolled ${die} + ${bonus} = ${total} against ${target}.`,
  }
}
