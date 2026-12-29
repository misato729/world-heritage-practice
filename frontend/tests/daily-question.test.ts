import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dailyAnswer, dailyQuestion } from '../server/services/daily-question.ts'
import pool from '../../content/daily/grade2.json' with { type: 'json' }

const start = Date.parse('2026-12-29T00:00:00+09:00')
const day = 86400000

test('JST days share one question, without repeats in each cycle or across boundaries', () => {
  let last = ''
  const seen = new Set<string>()
  for (let n = 0; n < 900; n++) {
    const now = start + n * day
    const item = dailyQuestion(now)
    assert.equal(item.remaining, day)
    assert.equal(dailyQuestion(now + day - 1).id, item.id)
    assert.notEqual(item.id, last)
    last = item.id
    seen.add(last)
    if ((n + 1) % pool.questions.length === 0) {
      assert.equal(seen.size, pool.questions.length)
      seen.clear()
    }
  }
})

test('all 30 public items hide answers and grade only a valid current choice', () => {
  for (let n = 0; n < pool.questions.length; n++) {
    const now = start + n * day
    const item = dailyQuestion(now)
    assert.deepEqual(Object.keys(item).sort(), ['choices', 'date', 'id', 'remaining', 'stem'])
    const row = pool.questions.find(q => q.id === item.id)!
    for (const choice of [1, 2, 3, 4]) {
      const result = dailyAnswer({ ...item, choice }, now)
      assert.equal(result.correct, row.correct_choice)
      assert.ok(result.explanation === row.explanation && result.source === row.source_text)
    }
    for (const choice of [null, 0, 5, 1.5, '1']) {
      assert.throws(() => dailyAnswer({ ...item, choice }, now), { status: 400 })
    }
    assert.throws(() => dailyAnswer({ ...item, choice: 1 }, now + day), { status: 409 })
    assert.throws(() => dailyAnswer({ ...item, id: 'other', choice: 1 }, now), { status: 409 })
  }
})
