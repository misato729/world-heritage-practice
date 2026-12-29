import { createHash } from 'node:crypto'
import pool from '../../../content/daily/grade2.json' with { type: 'json' }
import { fail } from '../core/errors.ts'

const dayMs = 86400000
const epoch = Date.UTC(2026, 11, 29)
const questions = pool.questions

// Stable across instances. Each cycle is a different permutation of the whole pool.
function shuffle(cycle: number) {
  return questions.map(question => ({
    question,
    rank: createHash('sha256').update(cycle + '/' + question.id).digest('hex'),
  })).sort((a, b) => a.rank.localeCompare(b.rank)).map(row => row.question)
}

function today(now: number) {
  const jst = now + 9 * 3600000
  const day = Math.floor((jst - epoch) / dayMs)
  const cycle = Math.floor(day / questions.length)
  const order = shuffle(cycle)
  const index = day - cycle * order.length
  // Only swap the first two so the previous cycle's last item is always known.
  if (index < 2 && order[0]!.id === shuffle(cycle - 1).at(-1)!.id) {
    order.unshift(order.splice(1, 1)[0]!)
  }
  return {
    date: new Date(jst).toISOString().slice(0, 10),
    question: order[index]!,
    remaining: dayMs - jst % dayMs,
  }
}

export function dailyQuestion(now = Date.now()) {
  const { date, question: { id, stem, choices }, remaining } = today(now)
  return { id, date, stem, choices, remaining }
}

export function dailyAnswer(input: unknown, now = Date.now()) {
  if (!input || typeof input !== 'object') fail(400, 'bad_request', '回答を選んでください')
  const { date, question } = today(now)
  const { id, date: requestedDate, choice } = input as Record<string, unknown>
  if (date !== requestedDate || question.id !== id) fail(409, 'expired', '今日の問題が変わりました')
  if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 1 || choice > question.choices.length) {
    fail(400, 'bad_request', '回答を選んでください')
  }
  return { correct: question.correct_choice, explanation: question.explanation, source: question.source_text }
}
