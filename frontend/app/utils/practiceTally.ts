import type { PracticePosition } from './practiceSequence.ts'

// Answers given in this browser tab, so that the completion screen can show a
// result to visitors who have no saved history. Holds correctness only: never
// the question text, the chosen option or the correct option.
export type PracticeTally = {
  owner: string
  results: Record<string, { correct: boolean, category: string }>
}

export type PracticeSummary = {
  total: number
  answered: number
  correct: number
  categories: { code: string, answered: number, correct: number }[]
  incorrect: PracticePosition[]
}

export const ANONYMOUS_OWNER = 'anonymous'
export const MAX_RETRY_POSITIONS = 500

export const emptyTally = (owner: string): PracticeTally => ({ owner, results: {} })
const positionKey = (grade: string, position: PracticePosition) => (
  `${grade}:${position.examNumber}.${position.questionNumber}`
)

export const parseTally = (raw: string | null): PracticeTally | null => {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    if (typeof value?.owner !== 'string' || !value.results || typeof value.results !== 'object' || Array.isArray(value.results)) return null
    const results = Object.fromEntries(Object.entries(value.results as Record<string, any>).filter(([, result]) => (
      typeof result?.correct === 'boolean' && typeof result.category === 'string'
    )))
    return { owner: value.owner, results }
  }
  catch { return null }
}

/**
 * Answers given before signing in carry over to the account that signs in.
 * Any other change of person starts from nothing.
 */
export const tallyForOwner = (tally: PracticeTally | null, owner: string): PracticeTally => {
  if (!tally) return emptyTally(owner)
  if (tally.owner === owner) return tally
  return tally.owner === ANONYMOUS_OWNER ? { ...tally, owner } : emptyTally(owner)
}

export const recordTally = (
  tally: PracticeTally,
  grade: string,
  position: PracticePosition,
  result: { correct: boolean, category: string },
): PracticeTally => ({
  ...tally,
  results: { ...tally.results, [positionKey(grade, position)]: result },
})

export const clearTally = (tally: PracticeTally, grade: string, positions: readonly PracticePosition[]): PracticeTally => {
  const finished = new Set(positions.map(position => positionKey(grade, position)))
  return { ...tally, results: Object.fromEntries(Object.entries(tally.results).filter(([key]) => !finished.has(key))) }
}

export const summarizeTally = (
  tally: PracticeTally,
  grade: string,
  positions: readonly PracticePosition[],
  categoryOrder: readonly string[],
): PracticeSummary => {
  const categories = new Map(categoryOrder.map(code => [code, { code, answered: 0, correct: 0 }]))
  const incorrect: PracticePosition[] = []
  let answered = 0
  let correct = 0
  for (const position of positions) {
    const result = tally.results[positionKey(grade, position)]
    if (!result) continue
    const category = categories.get(result.category)
    answered += 1
    if (category) category.answered += 1
    if (result.correct) {
      correct += 1
      if (category) category.correct += 1
    }
    else incorrect.push(position)
  }
  return {
    total: positions.length,
    answered,
    correct,
    categories: [...categories.values()].filter(category => category.answered > 0),
    incorrect,
  }
}

/** The single lowest category, or null when there is nothing to single out. */
export const weakestCategory = (summary: PracticeSummary) => {
  const ranked = [...summary.categories].sort((a, b) => a.correct / a.answered - b.correct / b.answered)
  const [lowest, next] = ranked
  if (!lowest || !next || lowest.correct === lowest.answered) return null
  return lowest.correct / lowest.answered < next.correct / next.answered ? lowest : null
}
