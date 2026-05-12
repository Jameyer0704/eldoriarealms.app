export type DiceExpression = {
  count: number
  sides: number
}

export type DiceRollResult = DiceExpression & {
  results: number[]
  modifier: number
  total: number
}

const dicePattern = /^(\d*)d(\d+)$/i

export function parseDiceExpression(expression: string): DiceExpression {
  const match = expression.trim().match(dicePattern)

  if (!match) {
    throw new Error(`Invalid dice expression: ${expression}`)
  }

  const count = match[1] ? Number.parseInt(match[1], 10) : 1
  const sides = Number.parseInt(match[2], 10)

  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error("Dice count must be between 1 and 100")
  }

  if (!Number.isInteger(sides) || sides < 2 || sides > 1000) {
    throw new Error("Dice sides must be between 2 and 1000")
  }

  return { count, sides }
}

export function rollDiceExpression(
  expression: string,
  modifier = 0,
  random: () => number = Math.random,
): DiceRollResult {
  const dice = parseDiceExpression(expression)
  const results = Array.from({ length: dice.count }, () => Math.floor(random() * dice.sides) + 1)
  const rawTotal = results.reduce((sum, result) => sum + result, 0)

  return {
    ...dice,
    results,
    modifier,
    total: rawTotal + modifier,
  }
}

export function formatModifier(modifier: number): string {
  if (modifier === 0) return ""
  return modifier > 0 ? `+${modifier}` : `${modifier}`
}

